import { Request, Response, Router } from 'express';
import { getPool, query } from '../lib/db';
import { randomUUID } from 'crypto';

const router = Router();

// Create a pending order (reserve stock)
router.post('/create-pending', async (req: Request, res: Response) => {
  const pool = await getPool();
  const conn = await pool.getConnection();
  try {
    const { customerInfo, shippingAddress, items, subtotal, shipping, total, paymentMethod } = req.body;
    if (!customerInfo || !shippingAddress || !items || !items.length) {
      conn.release();
      return res.status(400).json({ message: 'Missing required order information', status: 400 });
    }

    await conn.beginTransaction();

    // Validate stock and decrement quantities atomically
    for (const item of items) {
      const [rows] = await conn.query('SELECT stock_quantity FROM plants WHERE id = ? FOR UPDATE', [item.plantId]);
      const plant = rows && rows[0];
      if (!plant) {
        await conn.rollback();
        conn.release();
        return res.status(404).json({ message: `Plant not found: ${item.plantId}`, status: 404 });
      }
      if (plant.stock_quantity < item.quantity) {
        await conn.rollback();
        conn.release();
        return res.status(400).json({ message: `Insufficient stock for ${item.plantId}. Available: ${plant.stock_quantity}`, status: 400 });
      }
    }

    // Decrement stock
    for (const item of items) {
      await conn.query('UPDATE plants SET stock_quantity = GREATEST(0, stock_quantity - ?) WHERE id = ?', [item.quantity, item.plantId]);
      await conn.query('UPDATE plants SET in_stock = CASE WHEN stock_quantity > 0 THEN 1 ELSE 0 END WHERE id = ?', [item.plantId]);
    }

    const orderId = randomUUID();
    const orderNumber = `PL${Date.now().toString().slice(-6)}`;

    await conn.query('INSERT INTO orders (id, order_number, user_id, customer_name, customer_email, customer_phone, shipping_address, billing_address, subtotal, shipping_cost, tax_amount, total_amount, status, payment_status, payment_method, payment_details, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
      orderId, orderNumber, customerInfo.userId || null, customerInfo.name, customerInfo.email, customerInfo.phone || null, JSON.stringify(shippingAddress), JSON.stringify(null), subtotal, shipping, 0, total, 'pending', 'pending', paymentMethod || null, JSON.stringify({}), ''
    ]);

    const orderItems = items.map((item: any) => [randomUUID(), orderId, item.plantId, item.plantName || item.plant?.name || '', item.plantImageUrl || (item.plant && item.plant.images && item.plant.images[0]) || null, item.quantity, item.unit_price || item.plant?.price || 0, item.total_price || 0]);

    if (orderItems.length) {
      const placeholders = orderItems.map(() => '(?,?,?,?,?,?,?,?)').join(',');
      const flat = orderItems.flat();
      await conn.query(`INSERT INTO order_items (id, order_id, plant_id, plant_name, plant_image_url, quantity, unit_price, total_price) VALUES ${placeholders}`, flat);
    }

    await conn.commit();
    conn.release();

    res.json({ message: 'Pending order created successfully', success: true, orderId, order: { id: orderId, customerName: customerInfo.name, total } });
  } catch (err) {
    await conn.rollback().catch(() => {});
    conn.release();
    console.error('Pending order creation error:', err);
    res.status(500).json({ message: 'Failed to create pending order', status: 500 });
  }
});

// Confirm payment and complete order
router.post('/confirm-payment', async (req: Request, res: Response) => {
  try {
    const { orderId, paymentStatus } = req.body;
    if (!orderId || !paymentStatus) return res.status(400).json({ message: 'Order ID and payment status are required', status: 400 });

  const rows = await query('SELECT * FROM orders WHERE id = ? LIMIT 1', [orderId]);
  const order = rows && rows[0];
    if (!order) return res.status(404).json({ message: 'Order not found', status: 404 });
    if (order.status !== 'pending') return res.status(400).json({ message: 'Order is not in pending payment status', status: 400 });

  await query('UPDATE orders SET status = ?, payment_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', ['processing', paymentStatus, orderId]);

    res.json({ message: 'Payment confirmed and order completed successfully', success: true, order: { id: orderId, status: 'processing', paymentStatus } });
  } catch (err) {
    console.error('Payment confirmation error:', err);
    res.status(500).json({ message: 'Failed to confirm payment', status: 500 });
  }
});

// Create a new order (legacy)
router.post('/', async (req: Request, res: Response) => {
  try {
    const { customerInfo, shippingAddress, items, subtotal, shipping, total, paymentMethod } = req.body;
    if (!customerInfo || !shippingAddress || !items || !items.length) return res.status(400).json({ message: 'Missing required order information', status: 400 });

    const pool = await getPool();
    const orderId = randomUUID();
    const orderNumber = `PL${Date.now().toString().slice(-6)}`;

    await pool.query('INSERT INTO orders (id, order_number, user_id, customer_name, customer_email, customer_phone, shipping_address, billing_address, subtotal, shipping_cost, tax_amount, total_amount, status, payment_status, payment_method) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [orderId, orderNumber, customerInfo.userId || null, customerInfo.name, customerInfo.email, customerInfo.phone || null, JSON.stringify(shippingAddress), JSON.stringify(null), subtotal, shipping, 0, total, 'pending', 'completed', paymentMethod || null]);

    const orderItems = items.map((item: any) => [randomUUID(), orderId, item.plantId, item.plantName || item.plant?.name || '', item.plantImageUrl || null, item.quantity, item.unit_price || item.plant?.price || 0, item.total_price || 0]);
    if (orderItems.length) {
      const placeholders = orderItems.map(() => '(?,?,?,?,?,?,?,?)').join(',');
      const flat = orderItems.flat();
      await pool.query(`INSERT INTO order_items (id, order_id, plant_id, plant_name, plant_image_url, quantity, unit_price, total_price) VALUES ${placeholders}`, flat);
    }

    res.json({ message: 'Order created successfully', success: true, orderId, order: { id: orderId, customerName: customerInfo.name, total } });
  } catch (err) {
    console.error('Order creation error:', err);
    res.status(500).json({ message: 'Failed to create order', status: 500 });
  }
});

// Get all orders (admin)
router.get('/', async (_req: Request, res: Response) => {
  try {
  const orders = await query('SELECT * FROM orders ORDER BY created_at DESC');
  res.json({ orders });
  } catch (err) {
    console.error('Get orders error:', err);
    res.status(500).json({ message: 'Failed to fetch orders', status: 500 });
  }
});

// Get order by ID
router.get('/:orderId', async (req: Request, res: Response) => {
  try {
    const { orderId } = req.params;
  const rows = await query('SELECT * FROM orders WHERE id = ? LIMIT 1', [orderId]);
  if (!rows || rows.length === 0) return res.status(404).json({ message: 'Order not found', status: 404 });
  const order = rows[0];
  const items = await query('SELECT * FROM order_items WHERE order_id = ?', [orderId]);
  res.json({ order: { ...order, items } });
  } catch (err) {
    console.error('Get order error:', err);
    res.status(500).json({ message: 'Failed to fetch order', status: 500 });
  }
});

// Update order status
router.patch('/:orderId', async (req: Request, res: Response) => {
  try {
    const { orderId } = req.params;
    const { status, paymentStatus } = req.body;
  const rows = await query('SELECT * FROM orders WHERE id = ? LIMIT 1', [orderId]);
  if (!rows || rows.length === 0) return res.status(404).json({ message: 'Order not found', status: 404 });

  if (status) await query('UPDATE orders SET status = ? WHERE id = ?', [status, orderId]);
  if (paymentStatus) await query('UPDATE orders SET payment_status = ? WHERE id = ?', [paymentStatus, orderId]);

    res.json({ message: 'Order updated successfully', success: true, order: { id: orderId, status, paymentStatus } });
  } catch (err) {
    console.error('Update order error:', err);
    res.status(500).json({ message: 'Failed to update order', status: 500 });
  }
});

// Get order stats (basic)
router.get('/stats/dashboard', async (_req: Request, res: Response) => {
  try {
  const orders = await query('SELECT * FROM orders');
  const plants = await query('SELECT * FROM plants');
  const users = await query('SELECT * FROM users');

  const totalOrders = orders.length;
  const totalRevenue = orders.reduce((sum: number, o: any) => sum + Number(o.total_amount || 0), 0);

  const recentOrders = orders.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0,5);

  const stats = { totalOrders, totalRevenue, totalProducts: plants.length, totalUsers: users.length, recentOrders };
    res.json({ stats });
  } catch (err) {
    console.error('Get stats error:', err);
    res.status(500).json({ message: 'Failed to fetch statistics', status: 500 });
  }
});

// Get current user's orders (expects Authorization Bearer token or cookie validated by auth middleware — for now use email param)
router.get('/my', async (req: Request, res: Response) => {
  try {
    // This endpoint expects authentication, but to keep parity with legacy behavior, allow email query param
    const email = req.query.email as string | undefined;
    if (!email) return res.status(400).json({ message: 'Email query parameter required', status: 400 });
  const userRows = await query('SELECT id, email FROM users WHERE LOWER(email)=LOWER(?) LIMIT 1', [email]);
  if (!userRows || userRows.length === 0) return res.status(401).json({ message: 'Unauthorized', status: 401 });
  const user = userRows[0];
  const orders = await query('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [user.id]);
  res.json({ orders });
  } catch (err) {
    console.error('My orders error:', err);
    res.status(500).json({ message: 'Failed to fetch orders', status: 500 });
  }
});

export default router;

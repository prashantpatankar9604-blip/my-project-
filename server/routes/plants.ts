import { Request, Response, Router } from 'express';
import { getPool } from '../lib/db';

const router = Router();

function normalizePlantRow(row: any) {
  try {
    if (row.images && typeof row.images === 'string') row.images = JSON.parse(row.images);
  } catch (e) {
    row.images = [];
  }
  try {
    if (row.features && typeof row.features === 'string') row.features = JSON.parse(row.features);
  } catch (e) {
    row.features = [];
  }
  // convert tinyint fields
  row.featured = !!row.featured;
  row.trending = !!row.trending;
  row.in_stock = !!row.in_stock;
  row.is_new = !!row.is_new;
  return row;
}

async function getAllPlantsList() {
  const pool = await getPool();
  const [rows] = await pool.query('SELECT * FROM plants');
  return (rows as any[]).map(normalizePlantRow);
}

async function findPlantById(id: string) {
  const pool = await getPool();
  const [rows] = await pool.query('SELECT * FROM plants WHERE id = ? LIMIT 1', [id]);
  if (!rows || (Array.isArray(rows) && rows.length === 0)) return undefined;
  const row = (Array.isArray(rows) ? rows[0] : rows) as any;
  return normalizePlantRow(row);
}

// Public handlers
router.get('/', async (req: Request, res: Response) => {
  try {
    const plants = await getAllPlantsList();
    res.json({ plants });
  } catch (err) {
    console.error('Get plants error:', err);
    res.status(500).json({ message: 'Failed to fetch plants', status: 500 });
  }
});

router.get('/featured', async (req: Request, res: Response) => {
  try {
    const pool = await getPool();
    {
    const [rows] = await pool.query('SELECT * FROM plants WHERE featured = true');
    res.json({ plants: (rows as any[]).map(normalizePlantRow) });
  }
  } catch (err) {
    console.error('Get featured plants error:', err);
    res.status(500).json({ message: 'Failed to fetch featured plants', status: 500 });
  }
});

router.get('/trending', async (req: Request, res: Response) => {
  try {
    const pool = await getPool();
    {
    const [rows] = await pool.query('SELECT * FROM plants WHERE trending = true');
    res.json({ plants: (rows as any[]).map(normalizePlantRow) });
  }
  } catch (err) {
    console.error('Get trending plants error:', err);
    res.status(500).json({ message: 'Failed to fetch trending plants', status: 500 });
  }
});

router.get('/category/:category', async (req: Request, res: Response) => {
  try {
    const { category } = req.params;
    const pool = await getPool();
    const [rows] = await pool.query('SELECT * FROM plants WHERE category = ?', [category]);
    res.json({ plants: (rows as any[]).map(normalizePlantRow) });
  } catch (err) {
    console.error('Get plants by category error:', err);
    res.status(500).json({ message: 'Failed to fetch plants', status: 500 });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const pool = await getPool();
    const [rows] = await pool.query('SELECT * FROM plants WHERE id = ? LIMIT 1', [id]);
    if (!rows || (Array.isArray(rows) && rows.length === 0)) return res.status(404).json({ message: 'Plant not found', status: 404 });
    const plant = normalizePlantRow((rows as any[])[0]);
    res.json({ plant });
  } catch (err) {
    console.error('Get plant error:', err);
    res.status(500).json({ message: 'Failed to fetch plant', status: 500 });
  }
});

// Admin CRUD (basic)
router.post('/', async (req: Request, res: Response) => {
  try {
    const p = req.body;
    const pool = await getPool();
    await pool.query(
      'INSERT INTO plants (id, name, description, price, original_price, category, images, stock_quantity, features, care_level, sunlight_requirement, watering_frequency, pet_friendly, low_maintenance, rating, review_count, featured, trending, is_new, in_stock) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [p.id, p.name, p.description || null, p.price, p.original_price || null, p.category, JSON.stringify(p.images || []), p.stock_quantity || 0, JSON.stringify(p.features || []), p.care_level || null, p.sunlight_requirement || null, p.watering_frequency || null, !!p.pet_friendly, !!p.low_maintenance, p.rating || 0, p.review_count || 0, !!p.featured, !!p.trending, !!p.is_new, !!p.in_stock]
    );
    res.json({ success: true });
  } catch (err) {
    console.error('Create plant error:', err);
    res.status(500).json({ message: 'Failed to create plant', status: 500 });
  }
});

router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const p = req.body;
    const pool = await getPool();
    await pool.query('UPDATE plants SET name=?, description=?, price=?, original_price=?, category=?, images=?, stock_quantity=?, features=?, care_level=?, sunlight_requirement=?, watering_frequency=?, pet_friendly=?, low_maintenance=?, rating=?, review_count=?, featured=?, trending=?, is_new=?, in_stock=? WHERE id=?', [p.name, p.description || null, p.price, p.original_price || null, p.category, JSON.stringify(p.images || []), p.stock_quantity || 0, JSON.stringify(p.features || []), p.care_level || null, p.sunlight_requirement || null, p.watering_frequency || null, !!p.pet_friendly, !!p.low_maintenance, p.rating || 0, p.review_count || 0, !!p.featured, !!p.trending, !!p.is_new, !!p.in_stock, id]);
    res.json({ success: true });
  } catch (err) {
    console.error('Update plant error:', err);
    res.status(500).json({ message: 'Failed to update plant', status: 500 });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const pool = await getPool();
    await pool.query('DELETE FROM plants WHERE id = ?', [id]);
    res.json({ success: true });
  } catch (err) {
    console.error('Delete plant error:', err);
    res.status(500).json({ message: 'Failed to delete plant', status: 500 });
  }
});

export { getAllPlantsList, findPlantById };
export default router;

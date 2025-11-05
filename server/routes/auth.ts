import { Request, Response, Router } from "express";
import { getPool } from "../lib/db";
import bcrypt from "bcryptjs";
import { signToken, verifyToken } from "../lib/jwt";
import { randomUUID } from "crypto";

const router = Router();

// Helper: fetch user by email
async function findUserByEmail(email) {
  const pool = await getPool();
  const [rows] = await pool.query('SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1', [email]);
  return rows && rows[0] ? rows[0] : null;
}

// Helper: fetch user by id
async function findUserById(id) {
  const pool = await getPool();
  const [rows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
  return rows && rows[0] ? rows[0] : null;
}

// Register (email + password)
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { name, email, phone, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required', status: 400 });

    const existing = await findUserByEmail(email);
    if (existing) return res.status(409).json({ message: 'Email already registered', status: 409 });

    const id = randomUUID();
    const password_hash = await bcrypt.hash(password, 12);

    const pool = await getPool();
    const displayName = name || (email ? email.split('@')[0] : '');

    try {
      await pool.query(
        'INSERT INTO users (id, email, password_hash, name, phone, is_active, is_admin) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, email, password_hash, displayName, phone || '', true, false]
      );
    } catch (dbErr) {
      console.error('Database insert failed during register:', dbErr && dbErr.message ? dbErr.message : dbErr);
      // map some common errors
      // MySQL duplicate entry -> ER_DUP_ENTRY, Postgres duplicate key -> 23505
      if (dbErr && (dbErr.code === 'ER_DUP_ENTRY' || dbErr.code === '23505')) return res.status(409).json({ message: 'Email already registered', status: 409 });
      return res.status(500).json({ message: 'Database error during registration', status: 500 });
    }

    const token = signToken({ sub: id, email });
    // Cookie options: try to allow preview/proxy setups (SameSite=None requires Secure)
    const secure = req.secure || (req.headers['x-forwarded-proto'] === 'https');
    const cookieOptions: any = { httpOnly: true, sameSite: 'none' };
    if (secure) cookieOptions.secure = true;

    res.cookie('token', token, cookieOptions);

    // Fetch the created user to return canonical fields
    const user = await findUserById(id);
    return res.json({ success: true, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err) {
    console.error('Register error:', err && err.stack ? err.stack : err);
    return res.status(500).json({ message: 'Registration failed', status: 500 });
  }
});

// Login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required', status: 400 });

    const user = await findUserByEmail(email);
    if (!user) return res.status(401).json({ message: 'Invalid credentials', status: 401 });

    const valid = await bcrypt.compare(password, user.password_hash || '');
    if (!valid) return res.status(401).json({ message: 'Invalid credentials', status: 401 });
    if (!user.is_active) return res.status(403).json({ message: 'User is inactive', status: 403 });

    const token = signToken({ sub: user.id, email: user.email, isAdmin: !!user.is_admin });
    const secure = req.secure || (req.headers['x-forwarded-proto'] === 'https');
    const cookieOptions: any = { httpOnly: true, sameSite: 'none' };
    if (secure) cookieOptions.secure = true;
    res.cookie('token', token, cookieOptions);

    return res.json({ success: true, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Login failed', status: 500 });
  }
});

// Check auth
router.get('/me', async (req: Request, res: Response) => {
  try {
    const token = req.cookies?.token || (req.headers.authorization && req.headers.authorization.startsWith('Bearer ') ? req.headers.authorization.substring(7) : null);
    if (!token) return res.status(401).json({ message: 'No authentication token', status: 401 });

    let payload;
    try {
      payload = verifyToken(token);
    } catch (e) {
      return res.status(401).json({ message: 'Invalid token', status: 401 });
    }

    const user = await findUserById(payload.sub);
    if (!user) return res.status(404).json({ message: 'User not found', status: 404 });

    return res.json({ user: { id: user.id, email: user.email, name: user.name, isAdmin: !!user.is_admin } });
  } catch (err) {
    console.error('Auth check error:', err);
    return res.status(500).json({ message: 'Authentication check failed', status: 500 });
  }
});

// Logout
router.post('/logout', (_req: Request, res: Response) => {
  res.clearCookie('token');
  return res.json({ message: 'Logged out successfully', success: true });
});

// Send OTP to email (stored in DB)
router.post('/send-otp-email', async (req: Request, res: Response) => {
  try {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ message: 'Email is required', status: 400 });

    const pool = await getPool();
    // Ensure user exists (create if missing)
    let [rows] = await pool.query('SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1', [email]);
    let user = rows && rows[0] ? rows[0] : null;
    if (!user) {
      const id = randomUUID();
      await pool.query('INSERT INTO users (id, email, name, is_active, is_admin) VALUES (?, ?, ?, ?, ?)', [id, email, email.split('@')[0], true, false]);
      user = { id, email };
    }

    const { sendOTPEmail } = await import('../services/emailService');
    const result = await sendOTPEmail(email, user.id);
    if (!result.success) return res.status(500).json({ message: result.message || 'Failed to send OTP', status: 500 });

    // Do not return OTP in response unless demo mode
    return res.json({ success: true, message: result.message });
  } catch (err) {
    console.error('Send OTP error:', err);
    return res.status(500).json({ message: 'Failed to send OTP', status: 500 });
  }
});

// Verify OTP
router.post('/verify-otp-email', async (req: Request, res: Response) => {
  try {
    const { email, otp } = req.body || {};
    if (!email || !otp) return res.status(400).json({ message: 'Email and OTP are required', status: 400 });

    const { verifyOTP } = await import('../services/emailService');
    const result = await verifyOTP(email, otp);
    if (!result.success) return res.status(400).json({ message: result.message, status: 400 });

    // Issue token for user
    const userId = result.userId;
    const payloadUser = await findUserById(userId || '');
    if (!payloadUser) return res.status(404).json({ message: 'User not found', status: 404 });

    const token = signToken({ sub: payloadUser.id, email: payloadUser.email, isAdmin: !!payloadUser.is_admin });
    const secure = req.secure || (req.headers['x-forwarded-proto'] === 'https');
    const cookieOptions: any = { httpOnly: true, sameSite: 'none' };
    if (secure) cookieOptions.secure = true;
    res.cookie('token', token, cookieOptions);

    return res.json({ success: true, message: 'OTP verified and logged in', token: !!token });
  } catch (err) {
    console.error('Verify OTP error:', err);
    return res.status(500).json({ message: 'Failed to verify OTP', status: 500 });
  }
});

// Admin: list users (paginated)
router.get('/users', async (req: Request, res: Response) => {
  try {
    const token = req.cookies?.token || (req.headers.authorization && req.headers.authorization.startsWith('Bearer ') ? req.headers.authorization.substring(7) : null);
    if (!token) return res.status(401).json({ message: 'Unauthorized', status: 401 });
    let payload;
    try { payload = verifyToken(token); } catch (e) { return res.status(401).json({ message: 'Invalid token', status: 401 }); }
    if (!payload.isAdmin) return res.status(403).json({ message: 'Admin access required', status: 403 });

    const pool = await getPool();
    const [rows] = await pool.query('SELECT id, email, name, phone, is_active as isActive, created_at as createdAt, is_admin as isAdmin FROM users');
    return res.json({ users: rows });
  } catch (err) {
    console.error('Get users error:', err);
    return res.status(500).json({ message: 'Failed to fetch users', status: 500 });
  }
});

export default router;

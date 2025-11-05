import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'change_this_in_production';

export function signToken(payload, opts) {
  const jwtId = randomUUID();
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '30d', jwtid: jwtId, ...(opts||{}) });
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

export default { signToken, verifyToken };

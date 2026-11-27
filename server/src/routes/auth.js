import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { User } from '../models/User.js';
import { signToken, requireAdmin } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import { login, validate } from '../lib/validation.js';
import { config } from '../config.js';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.env === 'test' ? 1000 : 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'TooManyRequests', message: 'Too many login attempts, try again later' },
});

router.post('/login', loginLimiter, validate(login), async (req, res) => {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await user.verifyPassword(password))) throw new HttpError(401, 'Invalid credentials');
  res.json({ token: signToken(user), user: { id: user._id, email: user.email, role: user.role } });
});

router.get('/me', requireAdmin, async (req, res) => {
  const user = await User.findById(req.user.sub);
  if (!user) throw new HttpError(401, 'User no longer exists');
  res.json({ user: { id: user._id, email: user.email, role: user.role } });
});

export default router;

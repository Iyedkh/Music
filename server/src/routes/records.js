import { Router } from 'express';
import { Record } from '../models/Record.js';
import { requireAdmin } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import { listQuery, recordCreate, recordUpdate, validate } from '../lib/validation.js';

const router = Router();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', validate(listQuery, 'query'), async (req, res) => {
  const { inStock, q, condition } = req.valid.query;
  const filter = {};
  if (inStock) filter.inStock = inStock === 'true';
  if (condition) filter.condition = condition;
  if (q) {
    const re = new RegExp(escapeRe(q), 'i');
    filter.$or = [{ title: re }, { artist: re }, { genre: re }, { label: re }];
  }
  const records = await Record.find(filter).sort({ order: 1, _id: 1 });
  res.json({ count: records.length, records });
});

router.get('/:slug', async (req, res) => {
  const record = await Record.findOne({ slug: req.params.slug.toLowerCase() });
  if (!record) throw new HttpError(404, 'Record not found');
  res.json({ record });
});

router.post('/', requireAdmin, validate(recordCreate), async (req, res) => {
  const data = { ...req.valid.body };
  if (data.order === undefined) {
    const last = await Record.findOne().sort({ order: -1 }).select('order');
    data.order = (last?.order ?? -1) + 1;
  }
  const record = await Record.create(data);
  res.status(201).location(`/api/records/${record.slug}`).json({ record });
});

router.patch('/:id', requireAdmin, validate(recordUpdate), async (req, res) => {
  const record = await Record.findById(req.params.id);
  if (!record) throw new HttpError(404, 'Record not found');
  record.set(req.valid.body);
  // New background without an explicit textColor: let the model recompute contrast.
  if (req.valid.body.bgColor && !req.valid.body.textColor) record.textColor = undefined;
  await record.save();
  res.json({ record });
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const record = await Record.findByIdAndDelete(req.params.id);
  if (!record) throw new HttpError(404, 'Record not found');
  res.status(204).end();
});

export default router;

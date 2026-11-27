import { z } from 'zod';
import { CONDITIONS, FORMATS } from '../models/Record.js';

const hex = z.string().regex(/^#(?:[0-9a-fA-F]{3}){1,2}$/, 'Expected a hex color');

export const recordCreate = z
  .object({
    title: z.string().trim().min(1).max(120),
    artist: z.string().trim().min(1).max(120),
    slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80).optional(),
    price: z.number().int().nonnegative(), // integer cents
    condition: z.enum(CONDITIONS).optional(),
    format: z.enum(FORMATS).optional(),
    year: z.number().int().min(1900).max(2100).optional(),
    label: z.string().trim().max(80).optional(),
    catalogNo: z.string().trim().max(40).optional(),
    genre: z.string().trim().max(40).optional(),
    coverUrl: z.string().trim().min(1).max(500),
    coverCredit: z.string().trim().max(40).optional(),
    bgColor: hex,
    spineColor: hex,
    textColor: hex.optional(),
    spotifyUri: z
      .string()
      .regex(/^spotify:(track|album|episode):[A-Za-z0-9]{22}$/)
      .nullable()
      .optional(),
    order: z.number().int().optional(),
    inStock: z.boolean().optional(),
    official: z.boolean().optional(),
    youtubeIds: z.array(z.string().regex(/^[A-Za-z0-9_-]{11}$/, 'Expected a YouTube video id')).max(20).optional(),
  })
  .strict();

export const recordUpdate = recordCreate.partial().strict();

export const login = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(200),
});

export const listQuery = z.object({
  inStock: z.enum(['true', 'false']).optional(),
  q: z.string().trim().max(80).optional(),
  condition: z.enum(CONDITIONS).optional(),
});

/** Validates req[source]; parsed data lands on req.valid[source]. */
export const validate = (schema, source = 'body') => (req, _res, next) => {
  req.valid = { ...req.valid, [source]: schema.parse(req[source] ?? {}) };
  next();
};

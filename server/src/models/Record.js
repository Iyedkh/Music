import mongoose from 'mongoose';
import { slugify } from '../lib/slug.js';
import { readableOn } from '../lib/colors.js';

const HEX = /^#(?:[0-9a-fA-F]{3}){1,2}$/;
export const CONDITIONS = ['M', 'NM', 'VG+', 'VG', 'G'];
export const FORMATS = ['LP', '2xLP', 'EP', '7"', '10"', '12"'];

const recordSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    artist: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    price: { type: Number, required: true, min: 0 }, // integer cents
    condition: { type: String, enum: CONDITIONS, default: 'NM' },
    format: { type: String, enum: FORMATS, default: 'LP' },
    year: { type: Number, min: 1900, max: 2100 },
    label: { type: String, trim: true, maxlength: 80 },
    catalogNo: { type: String, trim: true, maxlength: 40 },
    genre: { type: String, trim: true, maxlength: 40 },
    coverUrl: { type: String, required: true },
    // Who supplied the artwork when it isn't the shop's own (e.g. 'Spotify'); shown as a credit.
    coverCredit: { type: String, trim: true, maxlength: 40 },
    bgColor: { type: String, required: true, match: HEX },
    spineColor: { type: String, required: true, match: HEX },
    textColor: { type: String, match: HEX },
    spotifyUri: {
      type: String,
      default: null,
      match: /^spotify:(track|album|episode):[A-Za-z0-9]{22}$/,
    },
    order: { type: Number, default: 0, index: true },
    // A real commercial release: plays its actual Spotify album and never the
    // shop's generated "pressing" (that would pass synth music off as the band).
    official: { type: Boolean, default: false },
    // Full songs from official YouTube uploads (artist or label channels), played in order.
    youtubeIds: {
      type: [{ type: String, match: /^[A-Za-z0-9_-]{11}$/ }],
      default: [],
      validate: { validator: (v) => v.length <= 20, message: 'At most 20 YouTube videos' },
    },
    inStock: { type: Boolean, default: true, index: true },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        return ret;
      },
    },
  },
);

recordSchema.pre('validate', function setDerived() {
  if (!this.slug && this.title && this.artist) this.slug = slugify(`${this.artist} ${this.title}`);
  if (!this.textColor && this.bgColor) this.textColor = readableOn(this.bgColor);
});

export const Record = mongoose.model('Record', recordSchema);

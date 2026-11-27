import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['admin'], default: 'admin' },
  },
  { timestamps: true },
);

userSchema.methods.verifyPassword = function verifyPassword(pw) {
  return bcrypt.compare(pw, this.passwordHash);
};

userSchema.statics.hashPassword = (pw) => bcrypt.hash(pw, 12);

export const User = mongoose.model('User', userSchema);

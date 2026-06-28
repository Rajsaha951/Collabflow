import mongoose from 'mongoose';
import crypto from 'crypto';

const invitationSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    invitedBy: { type: String, required: true }, // userId
    email:     { type: String, required: true, lowercase: true, trim: true },
    role:      { type: String, enum: ['editor', 'viewer'], default: 'viewer' },
    token:     { type: String, unique: true, default: () => crypto.randomBytes(32).toString('hex') },
    status:    { type: String, enum: ['pending', 'accepted', 'expired'], default: 'pending' },
    expiresAt: { type: Date,   default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
  },
  { timestamps: true, versionKey: false }
);

invitationSchema.index({ token: 1 });
invitationSchema.index({ project: 1, email: 1 }, { unique: true });
invitationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Invitation = mongoose.model('Invitation', invitationSchema);

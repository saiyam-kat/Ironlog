import mongoose from 'mongoose';

const weightEntrySchema = new mongoose.Schema(
  {
    weightKg: { type: Number, required: true, min: 20, max: 350 },
    recordedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: 80
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true
    },
    passwordHash: {
      type: String,
      required: true
    },
    preferredUnit: {
      type: String,
      enum: ['kg', 'lbs'],
      default: 'kg'
    },
    heightCm: {
      type: Number,
      min: 80,
      max: 260,
      default: null
    },
    bodyWeightKg: {
      type: Number,
      min: 20,
      max: 350,
      default: null
    },
    weightHistory: {
      type: [weightEntrySchema],
      default: []
    }
  },
  { timestamps: true }
);

userSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    preferredUnit: this.preferredUnit,
    heightCm: this.heightCm ?? null,
    bodyWeightKg: this.bodyWeightKg ?? null,
    weightHistory: (this.weightHistory || []).slice(-30),
    createdAt: this.createdAt
  };
};

const User = mongoose.model('User', userSchema);
export default User;

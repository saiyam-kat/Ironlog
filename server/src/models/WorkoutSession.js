import mongoose from 'mongoose';

export const MUSCLE_GROUPS = [
  'Chest',
  'Back',
  'Legs',
  'Shoulders',
  'Arms',
  'Core',
  'Full Body',
  'Cardio',
  'Other'
];

const setSchema = new mongoose.Schema(
  {
    setNumber: { type: Number, required: true, min: 1 },
    weight: { type: Number, required: true, min: 0, default: 0 },
    reps: { type: Number, required: true, min: 0, default: 0 },
    isWarmup: { type: Boolean, default: false },
    completed: { type: Boolean, default: true },
    isPR: { type: Boolean, default: false },
    prTypes: [
      {
        type: String,
        enum: ['max_weight', 'est_1rm', 'max_set_volume']
      }
    ]
  },
  { _id: false }
);

const exerciseEntrySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  muscleGroup: {
    type: String,
    enum: MUSCLE_GROUPS,
    default: 'Other'
  },
  notes: { type: String, default: '', trim: true },
  sets: [setSchema]
});

const workoutSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: [true, 'Workout title is required'],
      trim: true,
      maxlength: 120
    },
    date: {
      type: Date,
      default: Date.now,
      index: true
    },
    durationSeconds: {
      type: Number,
      default: 0,
      min: 0
    },
    sessionNotes: {
      type: String,
      default: '',
      trim: true
    },
    totalVolume: {
      type: Number,
      default: 0
    },
    totalSets: {
      type: Number,
      default: 0
    },
    prCount: {
      type: Number,
      default: 0
    },
    estimatedCalories: {
      type: Number,
      default: 0
    },
    bodyWeightSnapshotKg: {
      type: Number,
      default: null
    },
    exercises: [exerciseEntrySchema]
  },
  { timestamps: true }
);

workoutSessionSchema.index({ userId: 1, date: -1 });

const WorkoutSession = mongoose.model('WorkoutSession', workoutSessionSchema);
export default WorkoutSession;

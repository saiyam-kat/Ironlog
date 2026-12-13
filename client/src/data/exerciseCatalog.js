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

export const MUSCLE_BADGE_STYLES = {
  Chest: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  Back: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  Legs: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  Shoulders: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Arms: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Core: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  'Full Body': 'bg-lime-500/15 text-lime-300 border-lime-500/30',
  Cardio: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  Other: 'bg-slate-500/15 text-slate-300 border-slate-500/30'
};

export const EXERCISE_CATALOG = [
  // Chest
  { name: 'Barbell Bench Press', muscleGroup: 'Chest', equipment: 'Barbell' },
  { name: 'Incline Dumbbell Press', muscleGroup: 'Chest', equipment: 'Dumbbell' },
  { name: 'Incline Barbell Bench Press', muscleGroup: 'Chest', equipment: 'Barbell' },
  { name: 'Dumbbell Bench Press', muscleGroup: 'Chest', equipment: 'Dumbbell' },
  { name: 'Cable Chest Fly', muscleGroup: 'Chest', equipment: 'Cable' },
  { name: 'Pec Deck Machine Fly', muscleGroup: 'Chest', equipment: 'Machine' },
  { name: 'Chest Dips', muscleGroup: 'Chest', equipment: 'Bodyweight' },
  { name: 'Machine Chest Press', muscleGroup: 'Chest', equipment: 'Machine' },
  { name: 'Push-Ups', muscleGroup: 'Chest', equipment: 'Bodyweight' },

  // Back
  { name: 'Conventional Deadlift', muscleGroup: 'Back', equipment: 'Barbell' },
  { name: 'Pull-Ups', muscleGroup: 'Back', equipment: 'Bodyweight' },
  { name: 'Lat Pulldown', muscleGroup: 'Back', equipment: 'Cable' },
  { name: 'Barbell Bent-Over Row', muscleGroup: 'Back', equipment: 'Barbell' },
  { name: 'Seated Cable Row', muscleGroup: 'Back', equipment: 'Cable' },
  { name: 'One-Arm Dumbbell Row', muscleGroup: 'Back', equipment: 'Dumbbell' },
  { name: 'Chest-Supported T-Bar Row', muscleGroup: 'Back', equipment: 'Machine' },
  { name: 'Straight-Arm Lat Pulldown', muscleGroup: 'Back', equipment: 'Cable' },
  { name: 'Chin-Ups', muscleGroup: 'Back', equipment: 'Bodyweight' },

  // Legs
  { name: 'Barbell Back Squat', muscleGroup: 'Legs', equipment: 'Barbell' },
  { name: 'Romanian Deadlift (RDL)', muscleGroup: 'Legs', equipment: 'Barbell' },
  { name: 'Leg Press', muscleGroup: 'Legs', equipment: 'Machine' },
  { name: 'Bulgarian Split Squat', muscleGroup: 'Legs', equipment: 'Dumbbell' },
  { name: 'Hack Squat', muscleGroup: 'Legs', equipment: 'Machine' },
  { name: 'Lying Leg Curl', muscleGroup: 'Legs', equipment: 'Machine' },
  { name: 'Seated Leg Extension', muscleGroup: 'Legs', equipment: 'Machine' },
  { name: 'Barbell Hip Thrust', muscleGroup: 'Legs', equipment: 'Barbell' },
  { name: 'Standing Calf Raise', muscleGroup: 'Legs', equipment: 'Machine' },
  { name: 'Walking Lunges', muscleGroup: 'Legs', equipment: 'Dumbbell' },

  // Shoulders
  { name: 'Overhead Barbell Press (OHP)', muscleGroup: 'Shoulders', equipment: 'Barbell' },
  { name: 'Seated Dumbbell Shoulder Press', muscleGroup: 'Shoulders', equipment: 'Dumbbell' },
  { name: 'Dumbbell Lateral Raise', muscleGroup: 'Shoulders', equipment: 'Dumbbell' },
  { name: 'Cable Lateral Raise', muscleGroup: 'Shoulders', equipment: 'Cable' },
  { name: 'Face Pulls', muscleGroup: 'Shoulders', equipment: 'Cable' },
  { name: 'Rear Delt Reverse Pec Deck', muscleGroup: 'Shoulders', equipment: 'Machine' },
  { name: 'Arnold Press', muscleGroup: 'Shoulders', equipment: 'Dumbbell' },
  { name: 'Dumbbell Shrugs', muscleGroup: 'Shoulders', equipment: 'Dumbbell' },

  // Arms
  { name: 'Barbell Bicep Curl', muscleGroup: 'Arms', equipment: 'Barbell' },
  { name: 'EZ-Bar Preacher Curl', muscleGroup: 'Arms', equipment: 'Barbell' },
  { name: 'Incline Dumbbell Curl', muscleGroup: 'Arms', equipment: 'Dumbbell' },
  { name: 'Dumbbell Hammer Curl', muscleGroup: 'Arms', equipment: 'Dumbbell' },
  { name: 'Tricep Rope Pushdown', muscleGroup: 'Arms', equipment: 'Cable' },
  { name: 'Overhead Cable Tricep Extension', muscleGroup: 'Arms', equipment: 'Cable' },
  { name: 'Skull Crushers', muscleGroup: 'Arms', equipment: 'Barbell' },
  { name: 'Close-Grip Bench Press', muscleGroup: 'Arms', equipment: 'Barbell' },

  // Core & Full Body
  { name: 'Hanging Leg Raise', muscleGroup: 'Core', equipment: 'Bodyweight' },
  { name: 'Cable Crunch', muscleGroup: 'Core', equipment: 'Cable' },
  { name: 'Ab Wheel Rollout', muscleGroup: 'Core', equipment: 'Accessory' },
  { name: 'Weighted Plank', muscleGroup: 'Core', equipment: 'Bodyweight' },
  { name: 'Kettlebell Swing', muscleGroup: 'Full Body', equipment: 'Kettlebell' },
  { name: 'Farmer’s Walk', muscleGroup: 'Full Body', equipment: 'Dumbbell' }
];

export const QUICK_TEMPLATES = [
  {
    id: 'push-day',
    title: 'Push Day — Chest, Shoulders & Triceps',
    tag: 'Push',
    accent: 'from-rose-500/20 to-amber-500/10 border-rose-500/30',
    exercises: [
      { name: 'Barbell Bench Press', muscleGroup: 'Chest', defaultSets: 3 },
      { name: 'Incline Dumbbell Press', muscleGroup: 'Chest', defaultSets: 3 },
      { name: 'Seated Dumbbell Shoulder Press', muscleGroup: 'Shoulders', defaultSets: 3 },
      { name: 'Dumbbell Lateral Raise', muscleGroup: 'Shoulders', defaultSets: 3 },
      { name: 'Tricep Rope Pushdown', muscleGroup: 'Arms', defaultSets: 3 }
    ]
  },
  {
    id: 'pull-day',
    title: 'Pull Day — Back, Rear Delts & Biceps',
    tag: 'Pull',
    accent: 'from-sky-500/20 to-cyan-500/10 border-sky-500/30',
    exercises: [
      { name: 'Lat Pulldown', muscleGroup: 'Back', defaultSets: 3 },
      { name: 'Barbell Bent-Over Row', muscleGroup: 'Back', defaultSets: 3 },
      { name: 'Seated Cable Row', muscleGroup: 'Back', defaultSets: 3 },
      { name: 'Face Pulls', muscleGroup: 'Shoulders', defaultSets: 3 },
      { name: 'Dumbbell Hammer Curl', muscleGroup: 'Arms', defaultSets: 3 }
    ]
  },
  {
    id: 'leg-day',
    title: 'Leg Day — Quads, Hamstrings & Calves',
    tag: 'Legs',
    accent: 'from-violet-500/20 to-fuchsia-500/10 border-violet-500/30',
    exercises: [
      { name: 'Barbell Back Squat', muscleGroup: 'Legs', defaultSets: 4 },
      { name: 'Romanian Deadlift (RDL)', muscleGroup: 'Legs', defaultSets: 3 },
      { name: 'Leg Press', muscleGroup: 'Legs', defaultSets: 3 },
      { name: 'Lying Leg Curl', muscleGroup: 'Legs', defaultSets: 3 },
      { name: 'Standing Calf Raise', muscleGroup: 'Legs', defaultSets: 3 }
    ]
  },
  {
    id: 'upper-power',
    title: 'Upper Body Strength',
    tag: 'Upper',
    accent: 'from-lime-500/20 to-emerald-500/10 border-lime-500/30',
    exercises: [
      { name: 'Barbell Bench Press', muscleGroup: 'Chest', defaultSets: 4 },
      { name: 'Pull-Ups', muscleGroup: 'Back', defaultSets: 3 },
      { name: 'Overhead Barbell Press (OHP)', muscleGroup: 'Shoulders', defaultSets: 3 },
      { name: 'One-Arm Dumbbell Row', muscleGroup: 'Back', defaultSets: 3 },
      { name: 'Barbell Bicep Curl', muscleGroup: 'Arms', defaultSets: 3 }
    ]
  }
];

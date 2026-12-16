// Training content for the Fitness tab. Pure data so server and client can share it.
// Garage gym: dumbbells, bench, short barbell, heavy bag + regular bag, floor padding.
// Right knee (meniscus): no deep or heavy squatting, no jumping, controlled pivots.

export const LIFT_PLANS = [
  {
    key: 'A', name: 'Push', focus: 'Chest, shoulders, triceps',
    exercises: [
      { name: 'Barbell bench press', sets: 4, reps: '8', note: 'Last set 1-2 reps shy of failure' },
      { name: 'Incline dumbbell press', sets: 3, reps: '10', note: 'Bench set to ~30 degrees' },
      { name: 'Seated dumbbell shoulder press', sets: 3, reps: '10' },
      { name: 'Dumbbell lateral raise', sets: 3, reps: '12-15', note: 'Light, slow lowering' },
      { name: 'Overhead dumbbell triceps extension', sets: 3, reps: '12' },
      { name: 'Push-ups (burnout)', sets: 2, reps: 'to near failure' },
    ],
  },
  {
    key: 'B', name: 'Pull', focus: 'Back, rear delts, biceps',
    exercises: [
      { name: 'One-arm dumbbell row', sets: 4, reps: '10 / side', note: 'Hand and knee on bench; use the LEFT knee if the right is sore' },
      { name: 'Incline-bench chest-supported row', sets: 3, reps: '12', note: 'Lie chest-down on an inclined bench' },
      { name: 'Dumbbell pullover', sets: 3, reps: '12' },
      { name: 'Rear-delt fly (bent over or chest-supported)', sets: 3, reps: '15' },
      { name: 'Dumbbell curl', sets: 3, reps: '10' },
      { name: 'Hammer curl', sets: 3, reps: '12' },
    ],
  },
  {
    key: 'C', name: 'Legs (knee-friendly)', focus: 'Hamstrings, glutes, quads without deep knee bend',
    exercises: [
      { name: 'Dumbbell Romanian deadlift', sets: 4, reps: '10', note: 'Hinge at the hips; knees only slightly bent' },
      { name: 'Barbell hip thrust (back on bench)', sets: 4, reps: '10', note: 'Pad the bar; squeeze at the top' },
      { name: 'Goblet squat to bench (shallow)', sets: 3, reps: '10', note: 'Sit back to the bench, stop above any knee pain' },
      { name: 'Dumbbell glute bridge, single leg', sets: 3, reps: '12 / side' },
      { name: 'Standing calf raise (dumbbells)', sets: 4, reps: '15' },
      { name: 'Side-lying leg raise / clamshell', sets: 2, reps: '15 / side', note: 'Warms up the hips that protect the knee' },
    ],
  },
  {
    key: 'D', name: 'Upper Hypertrophy', focus: 'Chest, shoulders, arms, upper back',
    exercises: [
      { name: 'Close-grip barbell bench press', sets: 3, reps: '10' },
      { name: 'Dumbbell Arnold press', sets: 3, reps: '10' },
      { name: 'Dumbbell bench fly', sets: 3, reps: '12' },
      { name: 'Two-arm dumbbell row (hinged)', sets: 3, reps: '10' },
      { name: 'Lying dumbbell skull crusher', sets: 3, reps: '12' },
      { name: 'Alternating dumbbell curl', sets: 3, reps: '12' },
    ],
  },
  {
    key: 'E', name: 'Full Body + Core', focus: 'Posterior chain, pressing, trunk',
    exercises: [
      { name: 'Barbell Romanian deadlift (light to moderate)', sets: 3, reps: '8' },
      { name: 'Dumbbell bench press', sets: 3, reps: '10' },
      { name: 'One-arm dumbbell row', sets: 3, reps: '10 / side' },
      { name: 'Standing dumbbell shoulder press', sets: 3, reps: '10' },
      { name: 'Farmer carry (heavy dumbbells)', sets: 3, reps: '40 sec' },
      { name: 'Plank', sets: 3, reps: '45 sec' },
      { name: 'Dead bug', sets: 3, reps: '10 / side' },
    ],
  },
];

export const KICK_PLANS = [
  {
    key: 'K1', name: 'Technique Rounds', focus: 'Clean combos on the heavy bag',
    rounds: [
      'Warm-up: 2 x 2 min shadowboxing, light and loose',
      'R1-2 (3 min): jab-cross, jab-cross-hook',
      'R3-4 (3 min): jab-cross-hook-cross, add a body shot',
      'R5-6 (3 min): jab-cross + low kick, reset, repeat',
      '1 min rest between rounds',
      'Finisher: 3 x 30 sec plank, 3 x 12 bicycle crunches',
    ],
  },
  {
    key: 'K2', name: 'Power & Combos', focus: 'Heavier shots, 6 hard rounds',
    rounds: [
      'Warm-up: 2 x 2 min shadowboxing + dynamic stretches',
      'R1-2: 1-2-3-2 (jab, cross, hook, cross) at 70% power',
      'R3-4: 1-2 then teep (front push kick) then cross',
      'R5-6: all-out 10 sec power bursts, 20 sec technique',
      '1 min rest between rounds',
      'Cool-down: 5 min easy stretching, hips and calves',
    ],
  },
  {
    key: 'K3', name: 'Conditioning Intervals', focus: 'Low-impact cardio on the bag, no jumping',
    rounds: [
      'Warm-up: 3 min shadowboxing',
      '10 x (30 sec fast punches on the bag / 30 sec active rest)',
      '2 min rest',
      '6 x (20 sec knees and straight punches / 40 sec rest)',
      'Finisher: 3 x 12 sit-ups, 3 x 30 sec mountain climbers (slow)',
    ],
  },
  {
    key: 'K4', name: 'Defense & Footwork', focus: 'Movement, light kicks, lighter on the knee',
    rounds: [
      'Warm-up: 2 x 2 min shadowboxing with footwork',
      'R1-2: slip, roll and counter on the regular bag',
      'R3-4: jab, cross, hook with angle steps',
      'R5: kicks at 50-60% power; keep the right-knee pivot small',
      'R6: free flow, mixing everything',
      'Cool-down stretch, 5 min',
    ],
  },
];

export const KNEE_NOTE =
  'Right knee (meniscus): skip deep squats, lunges and jumping. Stop any movement that causes sharp pain, catching, or locking. ' +
  'This is not medical advice; check with a physical therapist or doctor before adding heavier leg work.';

// Progression phases. Phase advances after each full loop of the 5 lifting plans.
export const PHASES = [
  { name: 'Foundation', tip: 'Use the listed sets and reps with a weight that leaves 2-3 reps in reserve. Learn each movement.' },
  { name: 'Add reps', tip: 'Same weights as last loop, but add 1-2 reps on every set until you hit the top of the range.' },
  { name: 'Add load', tip: 'When you can finish all sets with good form, add 5 lb on barbell lifts or 2.5-5 lb per dumbbell.' },
  { name: 'Add a set', tip: 'Add one extra set to the big lifts (bench, rows, RDLs, hip thrusts). Keep the weight from last loop.' },
];

export function phaseFor(loop) {
  return PHASES[Math.max(0, loop - 1) % PHASES.length];
}

// Mifflin-St Jeor, male, 5'10", 160 lb, age 39. Light-to-moderate activity plus a lean-bulk surplus.
export const DEFAULTS = {
  calorie_goal: 2950,
  protein_goal: 160,
  start_weight: 160,
  goal_weight: 185,
};

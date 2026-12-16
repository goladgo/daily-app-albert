import { sql } from '@vercel/postgres';
import { LIFT_PLANS, KICK_PLANS, DEFAULTS } from './fitnessPlans';

let fitnessInitialized = false;

export async function ensureFitnessTables() {
  if (fitnessInitialized) return;
  await sql`CREATE TABLE IF NOT EXISTS fitness_settings (
    id INTEGER PRIMARY KEY,
    calorie_goal INTEGER NOT NULL,
    protein_goal INTEGER NOT NULL,
    goal_weight NUMERIC NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS fitness_meals (
    id SERIAL PRIMARY KEY,
    day DATE NOT NULL,
    name TEXT NOT NULL,
    calories INTEGER NOT NULL DEFAULT 0,
    protein NUMERIC NOT NULL DEFAULT 0,
    carbs NUMERIC NOT NULL DEFAULT 0,
    fat NUMERIC NOT NULL DEFAULT 0,
    source TEXT NOT NULL DEFAULT 'manual',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS fitness_meals_day_idx ON fitness_meals (day)`;
  await sql`CREATE TABLE IF NOT EXISTS fitness_workouts (
    id SERIAL PRIMARY KEY,
    day DATE NOT NULL,
    type TEXT NOT NULL,
    plan_key TEXT NOT NULL,
    plan_name TEXT NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS fitness_weights (
    day DATE PRIMARY KEY,
    lbs NUMERIC NOT NULL
  )`;
  await sql`INSERT INTO fitness_settings (id, calorie_goal, protein_goal, goal_weight)
    VALUES (1, ${DEFAULTS.calorie_goal}, ${DEFAULTS.protein_goal}, ${DEFAULTS.goal_weight})
    ON CONFLICT (id) DO NOTHING`;
  fitnessInitialized = true;
}

export function planFor(type, workouts) {
  const done = workouts.filter((w) => w.type === type).length;
  return type === 'lift' ? LIFT_PLANS[done % LIFT_PLANS.length] : KICK_PLANS[done % KICK_PLANS.length];
}

export function nextSession(workouts) {
  // workouts: newest first (by day, then id). Rotation is derived from the log,
  // so undo and backfilled days both just work.
  const liftDone = workouts.filter((w) => w.type === 'lift').length;
  const kickDone = workouts.filter((w) => w.type === 'kick').length;
  const last = workouts[0];
  const type = !last || last.type === 'kick' ? 'lift' : 'kick';
  return { type, plan: planFor(type, workouts), liftDone, kickDone, loop: Math.floor(liftDone / LIFT_PLANS.length) + 1 };
}

export { sql };

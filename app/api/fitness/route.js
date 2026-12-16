import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

import { sql, ensureFitnessTables, nextSession } from '@/lib/fitness';

export async function GET(req) {
  await ensureFitnessTables();
  const { searchParams } = new URL(req.url);
  const day = searchParams.get('day');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day || '')) {
    return NextResponse.json({ error: 'day=YYYY-MM-DD required' }, { status: 400 });
  }
  // Run sequentially: concurrent queries on the shared pool were returning mismatched results.
  const settings = await sql`SELECT calorie_goal, protein_goal, goal_weight FROM fitness_settings WHERE id = 1`;
  const meals = await sql`SELECT id, name, calories, protein, carbs, fat, source FROM fitness_meals WHERE day = ${day}::date ORDER BY id`;
  const workouts = await sql`SELECT id, day::text AS day, type, plan_key, plan_name, notes FROM fitness_workouts ORDER BY day DESC, id DESC LIMIT 400`;
  const weights = await sql`SELECT day::text AS day, lbs FROM fitness_weights ORDER BY day DESC LIMIT 90`;
  const week = await sql`SELECT day::text AS day, COALESCE(SUM(calories),0)::int AS calories FROM fitness_meals
        WHERE day > ${day}::date - 7 AND day <= ${day}::date GROUP BY day ORDER BY day`;
  const history = await sql`SELECT id, day::text AS day, type, plan_name FROM fitness_workouts WHERE day > ${day}::date - 400 ORDER BY day`;
  const wk = workouts.rows;
  return NextResponse.json({
    settings: { ...settings.rows[0], goal_weight: Number(settings.rows[0].goal_weight) },
    meals: meals.rows.map((m) => ({ ...m, protein: Number(m.protein), carbs: Number(m.carbs), fat: Number(m.fat) })),
    workouts: wk.slice(0, 14),
    next: nextSession(wk),
    weights: weights.rows.map((w) => ({ day: w.day, lbs: Number(w.lbs) })).reverse(),
    week: week.rows,
    history: history.rows,
    aiEnabled: !!process.env.AI_GATEWAY_API_KEY,
  });
}

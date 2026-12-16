import { NextResponse } from 'next/server';
import { sql, ensureFitnessTables, nextSession } from '@/lib/fitness';

export async function POST(req) {
  await ensureFitnessTables();
  const { day, notes } = await req.json();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day || '')) {
    return NextResponse.json({ error: 'day required' }, { status: 400 });
  }
  const { rows } = await sql`SELECT type FROM fitness_workouts ORDER BY id DESC`;
  const next = nextSession(rows);
  const text = notes ? String(notes).slice(0, 500) : null;
  await sql`INSERT INTO fitness_workouts (day, type, plan_key, plan_name, notes)
    VALUES (${day}::date, ${next.type}, ${next.plan.key}, ${next.plan.name}, ${text})`;
  return NextResponse.json({ ok: true });
}

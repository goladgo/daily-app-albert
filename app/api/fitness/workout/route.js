import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
import { sql, ensureFitnessTables, nextSession, planFor } from '@/lib/fitness';

export async function POST(req) {
  try {
    return await handle(req);
  } catch (e) {
    console.error('fitness workout POST failed', e);
    return NextResponse.json({ error: String(e?.message || e).slice(0, 200) }, { status: 500 });
  }
}

async function handle(req) {
  await ensureFitnessTables();
  const { day, notes, type } = await req.json();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day || '')) {
    return NextResponse.json({ error: 'day required' }, { status: 400 });
  }
  const { rows } = await sql`SELECT type FROM fitness_workouts ORDER BY day DESC, id DESC`;
  const next = nextSession(rows);
  // A backfilled day names its own type; otherwise log whatever is up next.
  const t = type === 'lift' || type === 'kick' ? type : next.type;
  const plan = t === next.type ? next.plan : planFor(t, rows);
  const text = notes ? String(notes).slice(0, 500) : null;
  await sql`INSERT INTO fitness_workouts (day, type, plan_key, plan_name, notes)
    VALUES (${day}::date, ${t}, ${plan.key}, ${plan.name}, ${text})`;
  return NextResponse.json({ ok: true });
}

import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
import { sql, ensureFitnessTables } from '@/lib/fitness';

export async function PUT(req) {
  await ensureFitnessTables();
  const b = await req.json();
  const cal = Math.round(Number(b.calorie_goal));
  const pro = Math.round(Number(b.protein_goal));
  const gw = Number(b.goal_weight);
  if (!(cal >= 1200 && cal <= 6000) || !(pro >= 20 && pro <= 400) || !(gw > 80 && gw < 400)) {
    return NextResponse.json({ error: 'values out of range' }, { status: 400 });
  }
  await sql`UPDATE fitness_settings SET calorie_goal = ${cal}, protein_goal = ${pro}, goal_weight = ${gw}, updated_at = now() WHERE id = 1`;
  return NextResponse.json({ ok: true });
}

import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
import { sql, ensureFitnessTables } from '@/lib/fitness';

export async function POST(req) {
  await ensureFitnessTables();
  const { day, lbs } = await req.json();
  const w = Number(lbs);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day || '') || !(w > 50 && w < 500)) {
    return NextResponse.json({ error: 'valid day and lbs required' }, { status: 400 });
  }
  await sql`INSERT INTO fitness_weights (day, lbs) VALUES (${day}::date, ${w})
    ON CONFLICT (day) DO UPDATE SET lbs = EXCLUDED.lbs`;
  return NextResponse.json({ ok: true });
}

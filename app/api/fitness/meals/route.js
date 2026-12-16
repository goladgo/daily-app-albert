import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
import { sql, ensureFitnessTables } from '@/lib/fitness';

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

export async function POST(req) {
  try {
    return await handle(req);
  } catch (e) {
    console.error('fitness meals POST failed', e);
    return NextResponse.json({ error: String(e?.message || e).slice(0, 200) }, { status: 500 });
  }
}

async function handle(req) {
  await ensureFitnessTables();
  const body = await req.json();
  const day = body.day;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day || '')) {
    return NextResponse.json({ error: 'day required' }, { status: 400 });
  }
  const items = Array.isArray(body.items) ? body.items : [];
  const source = body.source === 'photo' ? 'photo' : 'manual';
  const saved = [];
  for (const it of items.slice(0, 30)) {
    const name = String(it.name || '').trim().slice(0, 200);
    if (!name) continue;
    const { rows } = await sql`
      INSERT INTO fitness_meals (day, name, calories, protein, carbs, fat, source)
      VALUES (${day}::date, ${name}, ${Math.round(num(it.calories))}, ${num(it.protein)}, ${num(it.carbs)}, ${num(it.fat)}, ${source})
      RETURNING id, name, calories, protein, carbs, fat, source`;
    saved.push(rows[0]);
  }
  return NextResponse.json(saved);
}

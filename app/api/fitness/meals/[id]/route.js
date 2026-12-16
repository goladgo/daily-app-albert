import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
import { sql, ensureFitnessTables } from '@/lib/fitness';

export async function DELETE(_req, { params }) {
  await ensureFitnessTables();
  await sql`DELETE FROM fitness_meals WHERE id = ${Number(params.id)}`;
  return NextResponse.json({ ok: true });
}

import { NextResponse } from 'next/server';
import { sql, ensureFitnessTables } from '@/lib/fitness';

export async function DELETE(_req, { params }) {
  await ensureFitnessTables();
  await sql`DELETE FROM fitness_meals WHERE id = ${Number(params.id)}`;
  return NextResponse.json({ ok: true });
}

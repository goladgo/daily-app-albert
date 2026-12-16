import { NextResponse } from 'next/server';
import { sql, ensureFitnessTables } from '@/lib/fitness';

// Undo a logged session. The rotation is derived from the log, so it rewinds automatically.
export async function DELETE(_req, { params }) {
  await ensureFitnessTables();
  await sql`DELETE FROM fitness_workouts WHERE id = ${Number(params.id)}`;
  return NextResponse.json({ ok: true });
}

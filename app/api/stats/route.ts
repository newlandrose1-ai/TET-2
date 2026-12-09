export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const record = await prisma.runStats.create({
      data: {
        outcome: body?.outcome ?? 'unknown',
        waveReached: body?.waveReached ?? 0,
        timeElapsed: body?.timeElapsed ?? 0,
        dashKills: body?.dashKills ?? 0,
        totalKills: body?.totalKills ?? 0,
        chargesEarned: body?.chargesEarned ?? 0,
        chargesSpent: body?.chargesSpent ?? 0,
        chewsPerformed: body?.chewsPerformed ?? 0,
        armourGained: body?.armourGained ?? 0,
        damageDealt: body?.damageDealt ?? 0,
        damageTaken: body?.damageTaken ?? 0,
        scrapCollected: body?.scrapCollected ?? 0,
      },
    });
    return NextResponse.json({ id: record?.id });
  } catch (err: any) {
    // The game is also intended to run as a database-free vertical slice. Keep
    // a missing DATABASE_URL or unavailable database from turning a finished
    // run into a client-visible error; persistence becomes an optional layer.
    console.warn('Stats persistence unavailable:', err?.message ?? err);
    return NextResponse.json({ id: null, persisted: false }, { status: 202 });
  }
}

export async function GET() {
  try {
    const stats = await prisma.runStats.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return NextResponse.json(stats ?? []);
  } catch (err: any) {
    console.warn('Stats persistence unavailable:', err?.message ?? err);
    return NextResponse.json([]);
  }
}

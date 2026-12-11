import { NextResponse } from 'next/server';
import { getFlCoordinator, proxyFastApi } from '@/lib/flEngine';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const rawThresh = Number(searchParams.get('threshold') ?? 0.5);
  const threshold = Number.isFinite(rawThresh) ? Math.min(0.95, Math.max(0.05, rawThresh)) : 0.5;

  const remote = await proxyFastApi(`/analytics?threshold=${threshold}`, 'GET');
  if (remote?.confusionMatrix) {
    return NextResponse.json({ ...remote, engine: 'python-fastapi-uci-fl' });
  }

  return NextResponse.json({
    engine: 'node-uci-cardiac-fl',
    ...getFlCoordinator().getAnalytics(threshold),
  });
}

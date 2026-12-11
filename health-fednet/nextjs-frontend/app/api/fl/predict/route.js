import { NextResponse } from 'next/server';
import { getFlCoordinator, proxyFastApi } from '@/lib/flEngine';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const features = body?.features;
  if (!Array.isArray(features) || features.length < 13) {
    return NextResponse.json({ error: 'Expected 13 numeric clinical cardiac features.' }, { status: 400 });
  }

  const remote = await proxyFastApi('/predict', 'POST', { features });
  if (remote?.cadProbabilityPct !== undefined) {
    return NextResponse.json(remote);
  }

  return NextResponse.json(getFlCoordinator().predictPatient(features));
}

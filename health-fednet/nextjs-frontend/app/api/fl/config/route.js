import { NextResponse } from 'next/server';
import { getFlCoordinator, proxyFastApi } from '@/lib/flEngine';

export const dynamic = 'force-dynamic';

export async function GET() {
  const remote = await proxyFastApi('/config', 'GET');
  if (remote?.strategy) return NextResponse.json(remote);
  return NextResponse.json(getFlCoordinator().config);
}

export async function POST(req) {
  const body = await req.json();
  const remote = await proxyFastApi('/config', 'POST', body);
  if (remote?.strategy) return NextResponse.json(remote);
  const updated = getFlCoordinator().updateConfig(body);
  return NextResponse.json(updated);
}

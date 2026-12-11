import { NextResponse } from 'next/server';
import { getFlCoordinator, proxyFastApi } from '@/lib/flEngine';

export const dynamic = 'force-dynamic';

export async function GET() {
  const remote = await proxyFastApi('/checkpoint', 'GET');
  if (remote?.checkpoint_hash) return NextResponse.json(remote);
  return NextResponse.json(getFlCoordinator().exportCheckpoint());
}

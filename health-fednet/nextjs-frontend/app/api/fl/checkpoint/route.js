import { NextResponse } from 'next/server';
import { getHydratedFlCoordinator, proxyFastApi } from '@/lib/flEngine';

export const dynamic = 'force-dynamic';

export async function GET() {
  const remote = await proxyFastApi('/checkpoint', 'GET');
  if (remote?.checkpoint_hash) return NextResponse.json(remote);
  const coord = await getHydratedFlCoordinator();
  return NextResponse.json(coord.exportCheckpoint());
}

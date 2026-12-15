import { NextResponse } from 'next/server';
import { getHydratedFlCoordinator, proxyFastApi } from '@/lib/flEngine';

export const dynamic = 'force-dynamic';

export async function GET() {
  const remote = await proxyFastApi('/state', 'GET');
  if (remote?.nodes) {
    return NextResponse.json({ ...remote, engine: 'python-fastapi-uci-fl' });
  }
  const coord = await getHydratedFlCoordinator();
  return NextResponse.json(coord.getState());
}

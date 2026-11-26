import type { NextRequest } from 'next/server';
import { forwardCatalog } from '../forward';

export function POST(request: NextRequest) {
  return forwardCatalog(request, 'supplement');
}

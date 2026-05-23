import { NextResponse } from 'next/server';
import { Env } from '@/libs/Env';

export function proxy(): NextResponse {
  if (Env.NODE_ENV === 'production') {
    return new NextResponse(null, { status: 404 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/:path*'],
};

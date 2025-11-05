import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(req: NextRequest) {
  // Maintenance mode disabled - site is now live
  // if (process.env.NODE_ENV === 'production') {
  //   const url = req.nextUrl.clone();
  //   url.pathname = '/maintenance';
  //   return NextResponse.rewrite(url);
  // }

  return NextResponse.next();
}

export const config = {
  matcher: '/:path*',
};

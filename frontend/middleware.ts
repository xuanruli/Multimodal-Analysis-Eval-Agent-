import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const start = Date.now();
  const response = NextResponse.next();
  
  console.log(
    `[${new Date().toISOString()}] ${request.method} ${request.nextUrl.pathname} - ${Date.now() - start}ms`
  );
  
  return response;
}

export const config = {
  matcher: '/api/:path*',
};


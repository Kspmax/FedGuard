import { NextResponse } from 'next/server';

export function proxy(request) {
  const { pathname } = request.nextUrl;
  const roleCookie = request.cookies.get('hfn_role')?.value;

  // Enforce Doctor vs Organization boundary when a role cookie is present
  if (pathname.startsWith('/admin') && roleCookie === 'doctor') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  const response = NextResponse.next();
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|hero-depth.jpg).*)'],
};

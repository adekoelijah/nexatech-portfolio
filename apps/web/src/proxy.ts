import { NextResponse, type NextRequest } from 'next/server';

import { env } from './lib/env';

const PROTECTED = [
  '/dashboard',
  '/learn',
  '/live',
  '/certificates',
  '/my-courses',
  '/assignments',
  '/settings',
  '/instructor',
  '/admin',
];

/** Exchanges the refresh cookie for new session cookies, or returns null. */
async function refresh(request: NextRequest): Promise<string[] | null> {
  try {
    const response = await fetch(`${env.apiInternalUrl}/auth/refresh`, {
      method: 'POST',
      headers: {
        'X-Requested-With': 'nexatech',
        Cookie: request.cookies.toString(),
        'User-Agent': request.headers.get('user-agent') ?? '',
      },
      cache: 'no-store',
    });
    return response.ok ? response.headers.getSetCookie() : null;
  } catch {
    return null;
  }
}

/**
 * Renews an expired session before rendering, and redirects signed-out visitors away from
 * private pages. A convenience only: the API checks every request itself.
 */
export async function proxy(request: NextRequest) {
  let signedIn = request.cookies.has('nt_access');
  let setCookies: string[] = [];

  if (!signedIn && request.cookies.has('nt_refresh')) {
    setCookies = (await refresh(request)) ?? [];
    signedIn = setCookies.length > 0;
  }

  const { pathname, search } = request.nextUrl;
  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  let response: NextResponse;
  if (isProtected && !signedIn) {
    const login = new URL('/login', request.url);
    login.searchParams.set('next', `${pathname}${search}`);
    response = NextResponse.redirect(login);
  } else {
    // Let this render see the new cookies too, not only the next request.
    for (const cookie of setCookies) {
      const [pair = ''] = cookie.split(';');
      const separator = pair.indexOf('=');
      request.cookies.set(pair.slice(0, separator), decodeURIComponent(pair.slice(separator + 1)));
    }
    response = NextResponse.next({ request: { headers: request.headers } });
  }

  for (const cookie of setCookies) response.headers.append('Set-Cookie', cookie);
  return response;
}

export const config = {
  matcher: [
    {
      source: '/((?!_next/|.*\\..*).*)',
      // Prefetches would spend the single-use refresh token in the background.
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};

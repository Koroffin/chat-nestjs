import type { Handle } from '@sveltejs/kit';
import { redirect } from '@sveltejs/kit';
import jwt from 'jsonwebtoken';

// SECURITY: JWT secret must match backend configuration
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error(
    'JWT_SECRET environment variable must be set for authentication to work',
  );
}

// Public routes that don't require authentication
const PUBLIC_ROUTES = ['/login', '/signup'];

export const handle: Handle = async ({ event, resolve }) => {
  // Extract JWT from 'session' cookie
  const token = event.cookies.get('session');

  // Verify JWT and populate event.locals.user
  if (token) {
    try {
      // Verify JWT signature and expiration
      const payload = jwt.verify(token, JWT_SECRET) as {
        sub: string;
        username: string;
      };

      // Store user data in event.locals for access in load functions
      event.locals.user = {
        id: payload.sub,
        username: payload.username,
      };
    } catch (error) {
      // JWT verification failed (expired, invalid signature, etc.)
      // Silently treat as unauthenticated - don't log errors for normal expiration
      event.locals.user = undefined;
    }
  }

  // Get current path
  const path = event.url.pathname;

  // Redirect logic
  const isPublicRoute = PUBLIC_ROUTES.includes(path);
  const isAuthenticated = !!event.locals.user;

  if (!isAuthenticated && !isPublicRoute) {
    // Unauthenticated user trying to access protected route → redirect to /signup
    throw redirect(303, '/signup');
  }

  if (isAuthenticated && isPublicRoute) {
    // Authenticated user trying to access /login or /signup → redirect to /
    throw redirect(303, '/');
  }

  // Continue with request
  return resolve(event);
};

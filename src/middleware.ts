import { withAuth } from 'next-auth/middleware';

// Admin-only tool: the only access check is "is there a session at all".
// Page components still re-check server-side (defense in depth).
export default withAuth({
  callbacks: {
    authorized: ({ token }) => !!token,
  },
  pages: {
    signIn: '/login',
  },
});

export const config = {
  matcher: ['/admin/:path*'],
};

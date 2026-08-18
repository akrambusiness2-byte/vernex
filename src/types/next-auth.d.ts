import 'next-auth';
import 'next-auth/jwt';

// Augment next-auth's built-in types with the fields our callbacks add
// (see src/lib/auth.ts) so `session.user.id` type-checks everywhere. No
// role field — this app is admin-only, every account has full access.
declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
    };
  }

  interface User {
    id: string;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
  }
}

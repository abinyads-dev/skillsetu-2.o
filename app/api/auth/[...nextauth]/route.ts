import NextAuth from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';

// Validate required environment variables
const hasGoogleOAuth = process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET;

if (!hasGoogleOAuth) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Missing Google OAuth credentials. Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local');
  } else {
    console.warn('⚠️  Google OAuth credentials not configured. Configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local');
  }
}

if (!process.env.NEXTAUTH_SECRET) {
  console.warn('⚠️  NEXTAUTH_SECRET not set. Using default for development only.');
}

const providers = [];

if (hasGoogleOAuth) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    })
  );
}

const authOptions = {
  providers,
  secret: process.env.NEXTAUTH_SECRET || 'development-only-secret-change-in-production',
  session: {
    strategy: 'jwt' as const,
  },
  callbacks: {
    async jwt({ token, account, profile }: { token: any; account?: any; profile?: any }) {
      if (account) {
        token.accessToken = account.access_token;
      }
      if (profile) {
        token.name = profile.name;
        token.email = profile.email;
      }
      return token;
    },
    async session({ session, token }: { session: any; token: any }) {
      if (token) {
        session.user = {
          ...session.user,
          name: token.name as string,
          email: token.email as string,
        };
      }
      return session;
    },
  },
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };

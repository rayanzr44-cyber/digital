import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import prisma from './prisma';
import { getRolePermissionsFromDb } from './rolePermissionsStore';
import { getJwtSecret } from './authConstants';

/**
 * Verifies email + password against the SQL User table.
 * Returns sanitized user info or null if credentials are invalid.
 */
export async function authenticateUserCredentials(email, password) {
  if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
    return null;
  }

  const rawEmail = email.trim();
  if (!rawEmail) {
    return null;
  }

  let user = await prisma.user.findUnique({
    where: { email: rawEmail },
  });

  if (!user && rawEmail.toLowerCase() !== rawEmail) {
    user = await prisma.user.findUnique({
      where: { email: rawEmail.toLowerCase() },
    });
  }

  if (!user) {
    return null;
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    canHandleMessages: Boolean(user.canHandleMessages),
  };
}

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        return authenticateUserCredentials(
          credentials?.email,
          credentials?.password
        );
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session?.user && token?.id) {
        try {
          const dbUser = await prisma.user.findUnique({
            where: { id: token.id },
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              canHandleMessages: true,
            },
          });
          if (dbUser) {
            session.user.id = dbUser.id;
            session.user.name = dbUser.name;
            session.user.email = dbUser.email;
            session.user.role = dbUser.role;
            session.user.canHandleMessages = Boolean(dbUser.canHandleMessages);
            session.user.permissions = await getRolePermissionsFromDb(dbUser.role);
            return session;
          }
        } catch {
          // Fall back to token fields if DB lookup fails
        }
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.canHandleMessages = false;
        session.user.permissions = await getRolePermissionsFromDb(token.role);
      }
      return session;
    },
  },
  session: {
    strategy: 'jwt',
  },
  secret: getJwtSecret(),
};

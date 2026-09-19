import { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { userRepo } from "@/lib/repository/user-repository"
import bcrypt from "bcryptjs"

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  cookies: {
    sessionToken: {
      name: `next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: 'none',
        path: '/',
        secure: true,
      },
    },
    callbackUrl: {
      name: `next-auth.callback-url`,
      options: {
        sameSite: 'none',
        path: '/',
        secure: true,
      },
    },
    csrfToken: {
      name: `next-auth.csrf-token`,
      options: {
        sameSite: 'none',
        path: '/',
        secure: true,
      },
    },
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email or Username", type: "text" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }
        try {
          const user = await userRepo.findByEmailOrUsername(credentials.email);
          if (!user || !user.passwordHash) {
            return null;
          }
          const isPasswordValid = await bcrypt.compare(credentials.password, user.passwordHash);
          if (!isPasswordValid) {
            return null;
          }

          const status = user.status || 'active';
          if (status === 'suspended') {
            throw new Error('AccountSuspended: Your account has been suspended by an administrator.');
          }
          if (status === 'inactive') {
            throw new Error('AccountInactive: Your account is currently inactive. Please contact support.');
          }

          const displayName = user.displayName || '';
          const avatarInitials = user.avatarInitials || (displayName ? displayName.split(/\s+/).map((n: string) => n[0]).join('').substring(0, 2).toUpperCase() : (user.email ? user.email.substring(0, 2).toUpperCase() : 'U'));

          return {
            id: user._id.toString(),
            email: user.email,
            username: user.username || '',
            name: displayName || user.username || user.email,
            role: user.role || 'user',
            status,
            displayName: displayName,
            avatarInitials: avatarInitials,
          };
        } catch (err: any) {
          if (err?.message?.startsWith('AccountSuspended:') || err?.message?.startsWith('AccountInactive:')) {
            throw err;
          }
          console.error("Auth authorize error:", err);
          return null;
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.role = (user as any).role;
        token.status = (user as any).status || 'active';
        token.sub = user.id;
        token.username = (user as any).username;
        token.displayName = (user as any).displayName;
        token.avatarInitials = (user as any).avatarInitials;
      }
      if (trigger === "update" && session) {
        if (session.username !== undefined) token.username = session.username;
        if (session.displayName !== undefined) token.displayName = session.displayName;
        if (session.avatarInitials !== undefined) token.avatarInitials = session.avatarInitials;
        if (session.status !== undefined) token.status = session.status;
      }
      if (token?.email) {
        try {
          const dbUser = await userRepo.findByEmail(token.email as string);
          if (dbUser) {
            token.role = dbUser.role || token.role;
            token.status = dbUser.status || token.status || 'active';
            token.sub = dbUser._id?.toString() || token.sub;
            if (dbUser.username) token.username = dbUser.username;
            if (dbUser.displayName) token.displayName = dbUser.displayName;
          }
        } catch (err) {
          // ignore transient errors
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session?.user) {
        (session.user as any).role = token.role;
        (session.user as any).status = token.status || 'active';
        (session.user as any).id = token.sub;
        (session.user as any).username = token.username;
        (session.user as any).displayName = token.displayName;
        (session.user as any).avatarInitials = token.avatarInitials;
      }
      return session;
    }
  },
  pages: {
    signIn: '/signin',
  }
}

import { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { userRepo, computeAvatarInitials } from "@/lib/repository/user-repository"
import { checkStudentLoginRateLimit, recordStudentLoginAttempt } from "@/lib/rate-limiter"
import bcrypt from "bcryptjs"

export function assertNextAuthSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET?.trim()
  if (!secret) {
    throw new Error("NEXTAUTH_SECRET environment variable is required")
  }
  return secret
}

const nextAuthSecret =
  process.env.NEXT_PHASE === "phase-production-build"
    ? process.env.NEXTAUTH_SECRET
    : assertNextAuthSecret()

export const authOptions: NextAuthOptions = {
  secret: nextAuthSecret,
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
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
        userId: { label: "User ID", type: "text" },
        loginCode: { label: "Login Code", type: "text" },
        pin: { label: "PIN", type: "password" },
        authType: { label: "Auth Type", type: "text" }
      },
      async authorize(credentials, req) {
        assertNextAuthSecret();
        try {
          const forwarded = (req?.headers?.['x-forwarded-for'] as string) || '';
          const clientIp = forwarded ? forwarded.split(',')[0].trim() : ((req?.headers?.['x-real-ip'] as string) || '127.0.0.1');

          // --- STUDENT FAST CODE / PIN AUTHENTICATION FLOW ---
          if (
            credentials?.authType === 'student-code' ||
            credentials?.authType === 'pin' ||
            (credentials?.userId && (credentials?.loginCode || credentials?.pin))
          ) {
            const studentId = credentials?.userId?.trim() || (credentials as any)?.username?.trim();
            const code = (credentials?.loginCode || credentials?.pin || '').trim();

            if (!studentId || !code) {
              return null;
            }

            // Key student login lockout by username (plus IP ceiling inside rate-limiter)
            let rateLimitUsername = ((credentials as any)?.username || '').trim();
            if (!rateLimitUsername) {
              if (/^[0-9a-fA-F]{24}$/.test(studentId)) {
                const lookedUp = await userRepo.getUserById(studentId);
                rateLimitUsername = lookedUp?.username || studentId;
              } else {
                rateLimitUsername = studentId;
              }
            }

            // Enforce rate-limit: 5 consecutive failures per username = 60s lock, escalating + IP ceiling
            const rateLimit = await checkStudentLoginRateLimit(clientIp, rateLimitUsername);
            if (!rateLimit.allowed) {
              throw new Error(`RateLimited:${rateLimit.retryAfterSeconds}`);
            }

            const user = await userRepo.verifyStudentLoginCode(studentId, code);
            if (!user) {
              const attempt = await recordStudentLoginAttempt(clientIp, rateLimitUsername, false);
              if (attempt.locked) {
                throw new Error(`RateLimited:${attempt.retryAfterSeconds}`);
              }
              return null;
            }

            // Success resets rate limit counter for this student username
            await recordStudentLoginAttempt(clientIp, rateLimitUsername, true);

            const status = user.status || 'active';
            if (status === 'suspended') {
              throw new Error('AccountSuspended: Your account has been suspended by an administrator.');
            }
            if (status === 'inactive') {
              throw new Error('AccountInactive: Your account is currently inactive. Please contact support.');
            }

            const displayName = user.displayName || user.username || '';
            const avatarInitials = user.avatarInitials || computeAvatarInitials(displayName, user.email || user.username);

            userRepo.recordLastLogin(user._id.toString()).catch(() => {});

            return {
              id: user._id.toString(),
              email: user.email || '',
              username: user.username || '',
              name: displayName || user.username,
              role: user.role || 'user',
              status,
              displayName: displayName,
              avatarInitials: avatarInitials,
              authType: 'student-code'
            };
          }

          // --- STANDARD USERNAME + PASSWORD AUTHENTICATION FLOW ---
          const usernameInput = (credentials as any)?.username || (credentials as any)?.email;
          if (!usernameInput || !credentials?.password) {
            return null;
          }

          // Strictly authenticate via username (strip leading @ if user typed it)
          const cleanUsername = String(usernameInput).trim().toLowerCase().replace(/^@/, '');
          if (!cleanUsername) {
            return null;
          }
          const user = await userRepo.findByUsername(cleanUsername);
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
          const avatarInitials = user.avatarInitials || (displayName ? displayName.split(/\s+/).map((n: string) => n[0]).join('').substring(0, 2).toUpperCase() : (user.email ? user.email.substring(0, 2).toUpperCase() : (cleanUsername.substring(0, 2).toUpperCase() || 'U')));

          userRepo.recordLastLogin(user._id.toString()).catch(() => {});

          return {
            id: user._id.toString(),
            email: user.email || '',
            username: user.username || cleanUsername,
            name: displayName || user.username || cleanUsername,
            role: user.role || 'user',
            status,
            displayName: displayName,
            avatarInitials: avatarInitials,
            authType: 'password'
          };
        } catch (err: any) {
          if (
            err?.message?.startsWith('AccountSuspended:') ||
            err?.message?.startsWith('AccountInactive:') ||
            err?.message?.startsWith('RateLimited:')
          ) {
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
      assertNextAuthSecret();
      if (user) {
        token.role = (user as any).role;
        token.status = (user as any).status || 'active';
        token.sub = user.id;
        token.username = (user as any).username;
        token.displayName = (user as any).displayName;
        token.avatarInitials = (user as any).avatarInitials;
        token.authType = (user as any).authType || 'password';
      }
      if (trigger === "update" && session) {
        if (session.username !== undefined) token.username = session.username;
        if (session.displayName !== undefined) token.displayName = session.displayName;
        if (session.avatarInitials !== undefined) token.avatarInitials = session.avatarInitials;
        if (session.status !== undefined) token.status = session.status;
      }
      if (token?.sub) {
        try {
          const dbUser = await userRepo.getUserById(token.sub as string);
          if (dbUser) {
            token.role = dbUser.role || token.role;
            token.status = dbUser.status || token.status || 'active';
            if (dbUser.username) token.username = dbUser.username;
            if (dbUser.displayName) token.displayName = dbUser.displayName;
            if (dbUser.email) token.email = dbUser.email;
          }
        } catch (err) {
          // ignore transient errors
        }
      } else if (token?.username) {
        try {
          const dbUser = await userRepo.getUserByUsername(token.username as string);
          if (dbUser) {
            token.role = dbUser.role || token.role;
            token.status = dbUser.status || token.status || 'active';
            token.sub = dbUser._id || token.sub;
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
      assertNextAuthSecret();
      if (session?.user) {
        (session.user as any).role = token.role;
        (session.user as any).status = token.status || 'active';
        (session.user as any).id = token.sub;
        (session.user as any).username = token.username;
        (session.user as any).displayName = token.displayName;
        (session.user as any).avatarInitials = token.avatarInitials;
        (session.user as any).authType = token.authType;
      }
      return session;
    }
  },
  pages: {
    signIn: '/signin',
  }
}

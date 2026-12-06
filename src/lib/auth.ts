import { compare } from "bcryptjs";
import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { redirect } from "next/navigation";

import type { Role } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { clientIpFrom, rateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validations";

export type { Role };

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Електронна пошта", type: "email" },
        password: { label: "Пароль", type: "password" },
      },
      async authorize(credentials, request) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const email = parsed.data.email.toLowerCase();
        const ip = clientIpFrom(request?.headers) ?? "unknown";

        // next-auth повертає однакову помилку для будь-якої відмови,
        // тому перевищений ліміт не розкриває, чи існує акаунт.
        if (
          !rateLimit(
            `login:ip:${ip}`,
            RATE_LIMITS.loginPerIp.limit,
            RATE_LIMITS.loginPerIp.windowMs
          ).ok ||
          !rateLimit(
            `login:email:${email}`,
            RATE_LIMITS.loginPerEmail.limit,
            RATE_LIMITS.loginPerEmail.windowMs
          ).ok
        ) {
          return null;
        }

        const user = await db.user.findUnique({
          where: { email },
        });

        if (!user) {
          return null;
        }

        const passwordMatches = await compare(
          parsed.data.password,
          user.passwordHash
        );

        if (!passwordMatches) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        };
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
      if (session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
      }
      return session;
    },
  },
};

export async function getCurrentUser() {
  const session = await getServerSession(authOptions);
  return session?.user ?? null;
}

export async function requirePageRole(role: Role) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== role) {
    redirect(`/${user.role}`);
  }

  const dbUser = await db.user.findUnique({
    where: { id: user.id },
    select: { name: true },
  });

  return {
    ...user,
    name: dbUser?.name ?? user.name,
  };
}

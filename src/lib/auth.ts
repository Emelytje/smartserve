import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { verifyTotpCode } from "@/lib/totp";

export const { handlers, auth, signIn, signOut } = NextAuth({
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 dagen
  },
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "E-mail", type: "email" },
        password: { label: "Wachtwoord", type: "password" },
        twoFactorCode: { label: "2FA-code", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await prisma.user.findUnique({
          where: { email: (credentials.email as string).toLowerCase().trim() },
          include: {
            organizations: { include: { organization: true } },
            staffProfiles: { include: { restaurant: true } },
          },
        });

        if (!user || !user.passwordHash) return null;

        const isValid = await bcrypt.compare(
          credentials.password as string,
          user.passwordHash
        );
        if (!isValid) return null;

        // 2FA: vereist een geldige TOTP-code (RFC 6238) voordat login slaagt.
        if (user.twoFactorEnabled) {
          const code = credentials.twoFactorCode as string | undefined;
          if (!code) {
            throw new Error("TWO_FACTOR_REQUIRED");
          }
          if (!user.twoFactorSecret || !verifyTotpCode(user.twoFactorSecret, code)) {
            throw new Error("INVALID_2FA_CODE");
          }
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          organizations: user.organizations.map((ou) => ({
            id: ou.organization.id,
            name: ou.organization.name,
            role: ou.role,
          })),
          restaurants: user.staffProfiles.map((sp) => ({
            id: sp.restaurant.id,
            name: sp.restaurant.name,
            slug: sp.restaurant.slug,
            role: sp.role,
          })),
        } as any;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.organizations = (user as any).organizations;
        token.restaurants = (user as any).restaurants;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.sub;
        (session.user as any).organizations = token.organizations;
        (session.user as any).restaurants = token.restaurants;
      }
      return session;
    },
  },
});

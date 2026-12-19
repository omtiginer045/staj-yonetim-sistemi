// Auth.js v5 yapılandırması: e-posta + şifre (Credentials) ve DEMO_MODE'da demo girişi. Oturum JWT ile tutulur.
// Yetki kontrolü bununla bitmez: her sayfa ve sunucu eylemi lib/yetki.ts ile kullanıcıyı veritabanından yeniden okur.
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import type { Role } from "./generated/prisma/enums.ts";
import { prisma } from "./lib/db.ts";
import { loginSchema } from "./lib/dogrulama.ts";
import { audit } from "./lib/kayit-defteri.ts";
import { DEMO_UNIT, isDemoMode } from "./lib/ortam.ts";
import { verifyPassword } from "./lib/sifre.ts";

export class UnverifiedEmailError extends CredentialsSignin {
  code = "dogrulanmamis";
}

declare module "next-auth" {
  interface User {
    role?: Role;
    unitId?: string;
  }
  interface Session {
    user: { id: string; role: Role; unitId: string; name: string; email: string };
  }
}

const DEMO_ROLES = new Set<Role>(["STUDENT", "COMMISSION", "ADVISOR"]);

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 }, // 8 saat
  pages: { signIn: "/giris" },
  providers: [
    Credentials({
      id: "credentials",
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;
        const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
        const ok = user?.isActive && (await verifyPassword(user.passwordHash, parsed.data.password));
        if (!user || !ok) {
          await audit(user?.id ?? null, "giris.basarisiz", user ? { type: "user", id: user.id } : undefined);
          return null;
        }
        if (!user.emailVerifiedAt) throw new UnverifiedEmailError();
        await audit(user.id, "giris", { type: "user", id: user.id });
        return { id: user.id, name: user.name, email: user.email, role: user.role, unitId: user.unitId };
      },
    }),
    Credentials({
      id: "demo",
      credentials: { role: {} },
      async authorize(raw) {
        if (!isDemoMode()) return null;
        const role = String(raw?.role ?? "") as Role;
        if (!DEMO_ROLES.has(role)) return null;
        // Demo biriminin bu roldeki ilk (seed) hesabı; şifresi yoktur, yalnızca bu yoldan girilir.
        const user = await prisma.user.findFirst({
          where: { role, isActive: true, unit: { shortName: DEMO_UNIT } },
          orderBy: { createdAt: "asc" },
        });
        if (!user) return null;
        await audit(user.id, "giris.demo", { type: "user", id: user.id });
        return { id: user.id, name: user.name, email: user.email, role: user.role, unitId: user.unitId };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.role = user.role;
        token.unitId = user.unitId;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.sub ?? "";
      session.user.role = token.role as Role;
      session.user.unitId = token.unitId as string;
      return session;
    },
  },
});

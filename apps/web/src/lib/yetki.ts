// Veri erişim katmanı: oturumdaki kullanıcıyı veritabanından okur ve rolünü denetler.
// Her sayfa ve sunucu eylemi buradan geçer (CLAUDE.md: yetki kontrolü her uç noktada sunucu tarafında).
// JWT oturumu, devre dışı bırakılan hesabı kendiliğinden düşürmez; bu yüzden isActive her seferinde okunur.
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import type { Role } from "../generated/prisma/enums.ts";
import { prisma } from "./db.ts";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  unitId: string;
  unitIsDemo: boolean;
};

export async function getCurrentUser(): Promise<CurrentUser | null> {
  // Oturum her istekte okunur. Auth.js okurken rastgele değer ürettiği için Cache Components'a
  // bunun ön işlemede (prerender) değil istek anında yapılacağı söylenir.
  await io();
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, role: true, unitId: true, isActive: true, unit: { select: { isDemo: true } } },
  });
  if (!user || !user.isActive) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role, unitId: user.unitId, unitIsDemo: user.unit.isDemo };
}

export const HOME_BY_ROLE: Record<Role, string> = {
  STUDENT: "/ogrenci/basvuru",
  COMMISSION: "/komisyon",
  ADVISOR: "/danisman",
};

/** Giriş yoksa /giris'e, rol uymuyorsa kullanıcının kendi paneline yönlendirir. */
export async function requireUser(roles?: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/giris");
  if (roles && !roles.includes(user.role)) redirect(HOME_BY_ROLE[user.role]);
  return user;
}

export class ForbiddenError extends Error {
  constructor() {
    super("Bu işlem için yetkin yok.");
  }
}

/** Sunucu eylemleri için: yönlendirme yerine hata (eylem sonucu formda gösterilir). */
export async function requireActionUser(roles: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || !roles.includes(user.role)) throw new ForbiddenError();
  return user;
}

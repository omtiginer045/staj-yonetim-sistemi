// Şifre özeti: argon2id (@node-rs/argon2). Düz metin şifre hiçbir yerde saklanmaz ya da loglanmaz.
import { hash, verify } from "@node-rs/argon2";

export async function hashPassword(password: string): Promise<string> {
  return hash(password); // argon2id, kütüphanenin önerdiği varsayılan maliyet
}

export async function verifyPassword(passwordHash: string | null | undefined, password: string): Promise<boolean> {
  if (!passwordHash) return false;
  try {
    return await verify(passwordHash, password);
  } catch {
    return false; // bozuk özet
  }
}

// Ortam değişkenlerinden gelen ayarlar. Gizli değerler yalnızca sunucuda okunur.
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true";
}

/** Yayında öğrenci kaydı kapalı tutulur: gerçek öğrenci verisi toplanmasın (rapor 07). */
export function isRegistrationEnabled(): boolean {
  return process.env.REGISTRATION_ENABLED === "true";
}

export function appUrl(): string {
  return process.env.APP_URL ?? "http://localhost:3000";
}

export const MAIN_UNIT = "BIL"; // Bilgisayar Mühendisliği (seed)
export const DEMO_UNIT = "DEMO";

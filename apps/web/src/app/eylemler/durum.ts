// Sunucu eylemlerinin form sonucu (istemci ve sunucu ortak tipi).
export type ActionState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
  unverifiedEmail?: string;
  url?: string; // ör. Telegram bağlama bağlantısı
};

export function formValues(formData: FormData, keys: string[]): Record<string, string> {
  return Object.fromEntries(keys.map((key) => [key, String(formData.get(key) ?? "")]));
}

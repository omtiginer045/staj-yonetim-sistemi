import { describe, expect, it } from "vitest";
import { isValidWebhookSecret, parseUpdate, telegramLinkUrl } from "./telegram";
import { expiresAt, newToken } from "./token";

const update = (text: unknown, chat: Record<string, unknown> = { id: 12345, type: "private" }) => ({ update_id: 1, message: { message_id: 1, chat, text } });

describe("parseUpdate", () => {
  it("/start <kod>", () => {
    expect(parseUpdate(update("/start abc_DEF-123"))).toEqual({ chatId: "12345", command: "start", argument: "abc_DEF-123" });
  });
  it("/start (kodsuz) ve botun adıyla /stop", () => {
    expect(parseUpdate(update("/start"))).toEqual({ chatId: "12345", command: "start", argument: null });
    expect(parseUpdate(update("/stop@staj_bot"))).toEqual({ chatId: "12345", command: "stop", argument: null });
  });
  it("başka metin ve metinsiz mesaj", () => {
    expect(parseUpdate(update("merhaba"))?.command).toBe("other");
    expect(parseUpdate(update(undefined))?.command).toBe("other");
  });
  it("grup sohbeti ve mesaj olmayan güncelleme yok sayılır", () => {
    expect(parseUpdate(update("/start x", { id: -100, type: "group" }))).toBeNull();
    expect(parseUpdate({ update_id: 2, edited_message: {} })).toBeNull();
    expect(parseUpdate(null)).toBeNull();
  });
});

describe("webhook gizli değeri", () => {
  it("yalnızca birebir aynı değer geçer", () => {
    expect(isValidWebhookSecret("gizli-deger", "gizli-deger")).toBe(true);
    expect(isValidWebhookSecret("gizli-deger", "gizli-degeR")).toBe(false);
    expect(isValidWebhookSecret("gizli-deger", "kisa")).toBe(false);
    expect(isValidWebhookSecret("gizli-deger", null)).toBe(false);
    expect(isValidWebhookSecret(null, "x")).toBe(false);
  });
});

describe("bağlama kodu", () => {
  it("t.me start parametresine sığar (en çok 64 karakter, A-Z a-z 0-9 _ -)", () => {
    const code = newToken();
    expect(code).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
    expect(telegramLinkUrl("staj_bot", code)).toBe(`https://t.me/staj_bot?start=${code}`);
  });
  it("15 dakika geçerli", () => {
    const now = new Date("2026-12-20T10:00:00Z");
    expect(expiresAt("TELEGRAM_LINK", now).toISOString()).toBe("2026-12-20T10:15:00.000Z");
  });
});

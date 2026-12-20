import { describe, expect, it } from "vitest";
import { deliverAll, emailSkipReason, SKIP_REASONS, telegramDecision, telegramText, type ExternalChannel } from "./kanallar";
import type { Recipient } from "./sablonlar";

const student = (extra: Partial<Recipient> = {}): Recipient => ({
  id: "u1", name: "Deniz", email: "d@example.com", role: "STUDENT", unitIsDemo: false,
  emailNotifications: true, telegramChatId: null, telegramNotifications: false, ...extra,
});

describe("e-posta kararı", () => {
  it("demo biriminde e-posta gönderilmez", () => {
    expect(emailSkipReason(student({ unitIsDemo: true }), true)).toBe(SKIP_REASONS.demoEmail);
  });
  it("tercih kapalıysa gönderilmez", () => {
    expect(emailSkipReason(student({ emailNotifications: false }), true)).toBe(SKIP_REASONS.emailOff);
  });
  it("SMTP yoksa gönderilmez", () => {
    expect(emailSkipReason(student(), false)).toBe(SKIP_REASONS.smtpMissing);
  });
  it("gerçek birim, tercih açık, SMTP var: gönder", () => {
    expect(emailSkipReason(student(), true)).toBeNull();
  });
});

describe("Telegram kararı", () => {
  it("bağlı değilse kanal yok (kayıt yazılmaz)", () => {
    expect(telegramDecision(student(), true)).toBe("n/a");
  });
  it("öğrenci dışındaki rollerde kanal yok", () => {
    expect(telegramDecision(student({ role: "COMMISSION", telegramChatId: "1", telegramNotifications: true }), true)).toBe("n/a");
  });
  it("bağlı ama kapalı", () => {
    expect(telegramDecision(student({ telegramChatId: "1" }), true)).toBe(SKIP_REASONS.telegramOff);
  });
  it("bot ayarlı değil", () => {
    expect(telegramDecision(student({ telegramChatId: "1", telegramNotifications: true }), false)).toBe(SKIP_REASONS.botMissing);
  });
  it("demoda da gönderilir (karar 4)", () => {
    expect(telegramDecision(student({ unitIsDemo: true, telegramChatId: "1", telegramNotifications: true }), true)).toBe("send");
  });
  it("mesaj metni başlık, gövde ve tam bağlantı", () => {
    expect(telegramText({ title: "T", body: "B", link: "/ogrenci/basvuru" }, "https://site.example/")).toBe("T\n\nB\n\nhttps://site.example/ogrenci/basvuru");
  });
});

describe("deliverAll: bir kanalın hatası ötekini etkilemez", () => {
  const message = { recipient: student(), title: "T", body: "B", link: null };
  const ok = (name: "EMAIL" | "TELEGRAM"): ExternalChannel => ({ name, deliver: async () => ({ status: "SENT", detail: null }) });
  const broken = (name: "EMAIL" | "TELEGRAM"): ExternalChannel => ({ name, deliver: async () => { throw new Error("bağlantı koptu"); } });

  it("istisna atan kanal FAILED kaydedilir, öteki gönderir", async () => {
    const saved: unknown[] = [];
    const rows = await deliverAll("n1", message, [broken("EMAIL"), ok("TELEGRAM")], [], async (row) => saved.push(row));
    expect(rows).toEqual([
      { notificationId: "n1", channel: "EMAIL", status: "FAILED", detail: "Kanal hata verdi (ayrıntı sunucu logunda)." },
      { notificationId: "n1", channel: "TELEGRAM", status: "SENT", detail: null },
    ]);
    expect(saved).toHaveLength(2);
  });
  it("kaydı yazılamayan kanal ötekini durdurmaz", async () => {
    const rows = await deliverAll("n1", message, [ok("EMAIL"), ok("TELEGRAM")], [], async (row) => {
      if (row.channel === "EMAIL") throw new Error("veritabanı");
    });
    expect(rows.map((r) => r.channel)).toEqual(["TELEGRAM"]);
  });
  it("geçerli olmayan kanal kayıt üretmez; daha önce gönderilmiş kanal tekrarlanmaz", async () => {
    const na: ExternalChannel = { name: "TELEGRAM", deliver: async () => null };
    let calls = 0;
    const counted: ExternalChannel = { name: "EMAIL", deliver: async () => { calls++; return { status: "SENT", detail: null }; } };
    expect(await deliverAll("n1", message, [na], [], async () => {})).toEqual([]);
    expect(await deliverAll("n1", message, [counted], ["EMAIL"], async () => {})).toEqual([]);
    expect(calls).toBe(0);
  });
});

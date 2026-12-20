import { describe, expect, it } from "vitest";
import type { InternshipStatus } from "../generated/prisma/enums.ts";
import { statusChart, type ChartInput } from "./durum-cizelgesi";
import { STATUS_HINTS } from "./durumlar";

const at = (iso: string) => new Date(iso);
const h = (fromStatus: InternshipStatus | null, toStatus: InternshipStatus, iso: string) => ({ fromStatus, toStatus, createdAt: at(iso) });

const base: ChartInput = {
  status: "DRAFT", abroad: false, startDate: null, endDate: null, approvedAt: null, gradedAt: null,
  history: [h(null, "DRAFT", "2027-06-10T08:00:00Z")],
};
const byKey = (input: ChartInput) => Object.fromEntries(statusChart(input).map((s) => [s.key, s]));

describe("durum çizelgesi", () => {
  it("taslak, tarihsiz: 12 aşama, taslak şu an, diğerleri sırada ve tarihsiz", () => {
    const stages = statusChart(base);
    expect(stages.map((s) => s.key)).toEqual([
      "DRAFT", "AI_CHECK", "COMMISSION_REVIEW", "SENT_TO_OFFICE", "SGK_CHECK", "IN_INTERNSHIP",
      "LOGBOOK_PENDING", "LOGBOOK_REVIEW", "RECORD_PENDING", "APPROVED", "TRANSFERRED", "GRADED",
    ]);
    expect(stages[0].state).toBe("current");
    expect(stages[0].note).toBe(STATUS_HINTS.DRAFT);
    expect(stages.slice(1).every((s) => s.state === "upcoming" && s.date === null)).toBe(true);
    expect(stages.at(-1)?.name).toBe("Not girildi");
  });

  it("yurt dışı stajda SGK aşaması yoktur", () => {
    const keys = statusChart({ ...base, abroad: true }).map((s) => s.key);
    expect(keys).toHaveLength(11);
    expect(keys).not.toContain("SGK_CHECK");
  });

  it("yapay zekâ reddi: yapay zekâ aşaması düzeltme bekliyor", () => {
    const s = byKey({
      ...base, status: "NEEDS_FIX",
      history: [h(null, "DRAFT", "2027-06-10T08:00:00Z"), h("DRAFT", "AI_CHECK", "2027-06-11T08:00:00Z"), h("AI_CHECK", "NEEDS_FIX", "2027-06-11T08:01:00Z")],
    });
    expect(s.DRAFT.state).toBe("done");
    expect(s.AI_CHECK.state).toBe("fix");
    expect(s.AI_CHECK.note).toBe("Düzeltme bekleniyor");
    expect(s.COMMISSION_REVIEW.state).toBe("upcoming");
  });

  it("komisyon reddi: komisyon aşaması düzeltme bekliyor", () => {
    const s = byKey({
      ...base, status: "NEEDS_FIX",
      history: [
        h(null, "DRAFT", "2027-06-10T08:00:00Z"), h("DRAFT", "AI_CHECK", "2027-06-11T08:00:00Z"),
        h("AI_CHECK", "COMMISSION_REVIEW", "2027-06-11T08:01:00Z"), h("COMMISSION_REVIEW", "NEEDS_FIX", "2027-06-12T08:00:00Z"),
      ],
    });
    expect(s.AI_CHECK.state).toBe("done");
    expect(s.COMMISSION_REVIEW.state).toBe("fix");
  });

  it("düzeltmede, kaynak geçmişte yoksa yapay zekâ aşaması işaretlenir", () => {
    expect(byKey({ ...base, status: "NEEDS_FIX", history: [] }).AI_CHECK.state).toBe("fix");
  });

  it("onaylı ama gönderilmemiş başvuru: komisyon aşaması şu an, onay tarihli not", () => {
    const s = byKey({ ...base, status: "COMMISSION_REVIEW", approvedAt: at("2027-06-14T09:00:00Z") });
    expect(s.COMMISSION_REVIEW.state).toBe("current");
    expect(s.COMMISSION_REVIEW.note).toBe("Komisyon onayladı (14.06.2027); staj bürosuna gönderilmesi bekleniyor.");
  });

  it("tahmini tarihler yalnızca kurallardan: SGK, staj başlangıcı, defter", () => {
    const s = byKey({ ...base, status: "SENT_TO_OFFICE", startDate: "2027-08-03", endDate: "2027-08-28" });
    expect(s.SGK_CHECK).toMatchObject({ state: "upcoming", date: "2027-07-31", estimated: true });
    expect(s.IN_INTERNSHIP).toMatchObject({ date: "2027-08-03", estimated: true });
    expect(s.LOGBOOK_PENDING).toMatchObject({ date: "2027-08-29", estimated: true });
    expect(s.LOGBOOK_REVIEW.date).toBeNull();
    expect(s.APPROVED.date).toBeNull();
  });

  it("tamamlanan aşamanın tarihi o duruma son giriş (Türkiye günü)", () => {
    const s = byKey({
      ...base, status: "COMMISSION_REVIEW",
      history: [
        h(null, "DRAFT", "2027-06-10T08:00:00Z"), h("DRAFT", "AI_CHECK", "2027-06-11T08:00:00Z"),
        h("AI_CHECK", "NEEDS_FIX", "2027-06-11T08:01:00Z"), h("NEEDS_FIX", "DRAFT", "2027-06-12T08:00:00Z"),
        h("DRAFT", "AI_CHECK", "2027-06-13T22:30:00Z"), h("AI_CHECK", "COMMISSION_REVIEW", "2027-06-13T22:31:00Z"),
      ],
    });
    expect(s.AI_CHECK).toMatchObject({ state: "done", date: "2027-06-14", estimated: false });
    expect(s.COMMISSION_REVIEW).toMatchObject({ state: "current", date: "2027-06-14" });
  });

  it("defterde sayfa reddi: defter aşaması şu an, ret notuyla", () => {
    const s = byKey({
      ...base, status: "LOGBOOK_PENDING",
      history: [h("LOGBOOK_PENDING", "LOGBOOK_REVIEW", "2027-09-01T08:00:00Z"), h("LOGBOOK_REVIEW", "LOGBOOK_PENDING", "2027-09-02T08:00:00Z")],
    });
    expect(s.LOGBOOK_PENDING.state).toBe("current");
    expect(s.LOGBOOK_PENDING.note).toBe("Komisyon bazı sayfaları reddetti; defterin tamamını yeniden yükleyin.");
    expect(s.LOGBOOK_REVIEW.state).toBe("upcoming");
  });

  it("aktarılmış, not girilmemiş: aktarım şu an, not sırada", () => {
    const s = byKey({ ...base, status: "TRANSFERRED" });
    expect(s.TRANSFERRED).toMatchObject({ state: "current", note: STATUS_HINTS.TRANSFERRED });
    expect(s.GRADED.state).toBe("upcoming");
  });

  it("not girilmiş: bütün aşamalar tamam, not tarihi gradedAt günü; GRADE_PENDING de aynı", () => {
    for (const status of ["TRANSFERRED", "GRADE_PENDING"] as const) {
      const stages = statusChart({ ...base, status, gradedAt: at("2027-10-05T10:00:00Z") });
      expect(stages.every((s) => s.state === "done")).toBe(true);
      expect(stages.at(-1)).toMatchObject({ key: "GRADED", date: "2027-10-05" });
    }
  });

  it("geçmişte görünmeyen ara aşama tamamlanmış sayılır ama tarihsizdir", () => {
    const s = byKey({ ...base, status: "IN_INTERNSHIP", startDate: "2027-08-03", endDate: "2027-08-28", history: [] });
    expect(s.SGK_CHECK).toMatchObject({ state: "done", date: null, estimated: false });
    expect(s.IN_INTERNSHIP.state).toBe("current");
    expect(s.LOGBOOK_PENDING).toMatchObject({ date: "2027-08-29", estimated: true });
  });
});

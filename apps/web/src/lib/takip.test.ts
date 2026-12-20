import { describe, expect, it } from "vitest";
import { dailySteps, type TrackedInternship } from "./takip";

const base: TrackedInternship = { status: "SENT_TO_OFFICE", abroad: false, startDate: "2027-07-05", sgkConfirmed: false };
const to = (i: TrackedInternship, today: string) => dailySteps(i, today).map((s) => s.to);

describe("günlük geçişler (GR-30, GR-31)", () => {
  it("başlangıca 3 günden fazla varken bir şey olmaz", () => {
    expect(to(base, "2027-07-01")).toEqual([]);
  });
  it("3 gün kala SGK kontrolüne geçer", () => {
    expect(to(base, "2027-07-02")).toEqual(["SGK_CHECK"]);
  });
  it("cron birkaç gün çalışmadıysa: başlangıç geçmiş, SGK işaretli değil → yalnızca SGK kontrolü", () => {
    expect(to(base, "2027-07-08")).toEqual(["SGK_CHECK"]);
  });
  it("başlangıç günü, SGK işaretli → SGK kontrolü ve staj", () => {
    expect(to({ ...base, sgkConfirmed: true }, "2027-07-05")).toEqual(["SGK_CHECK", "IN_INTERNSHIP"]);
  });
  it("SGK kontrolünde: başlangıçtan önce beklenir, işaretsiz kalınca beklenir, işaretliyse başlar", () => {
    const sgk = { ...base, status: "SGK_CHECK" as const };
    expect(to({ ...sgk, sgkConfirmed: true }, "2027-07-04")).toEqual([]);
    expect(to(sgk, "2027-07-05")).toEqual([]);
    expect(to({ ...sgk, sgkConfirmed: true }, "2027-07-06")).toEqual(["IN_INTERNSHIP"]);
  });
  it("yurt dışı: SGK adımı atlanır, başlangıç günü staj başlar", () => {
    const abroad = { ...base, abroad: true };
    expect(to(abroad, "2027-07-02")).toEqual([]);
    expect(to(abroad, "2027-07-05")).toEqual(["IN_INTERNSHIP"]);
  });
  it("başka durumlar ve tarihsiz staj değişmez", () => {
    expect(to({ ...base, status: "COMMISSION_REVIEW" }, "2027-07-05")).toEqual([]);
    expect(to({ ...base, startDate: null }, "2027-07-05")).toEqual([]);
  });
});

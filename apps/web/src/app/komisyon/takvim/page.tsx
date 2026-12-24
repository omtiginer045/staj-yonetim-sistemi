// GR-80: akademik takvim, sınav haftaları ve tatiller. Ekran taslağı gösterir; yayımdakiyle farkı üstte listelenir.
import Link from "next/link";
import { Suspense } from "react";
import { Card, Chip, Loading, Notice, PageTitle } from "@/components/ui";
import { prisma } from "@/lib/db";
import { formatIso } from "@/lib/is-gunu";
import { loadPublishedCalendar } from "@/lib/takvim";
import { calendarDiff, calendarWarnings, holidayRange, type CalendarData, type HolidayData, type YearData } from "@/lib/takvim-taslagi";
import { applicationsWaitingForCalendar } from "@/lib/takvim-veri";
import { formatDateTime, todayIsoInTurkey } from "@/lib/tarih";
import { requireUser } from "@/lib/yetki";
import { DraftDecision, HolidayForm, Recheck, RemoveHoliday, RemoveYear, YearForm } from "./formlar";

const range = (start: string | null, end: string | null) => (start && end ? `${formatIso(start)} – ${formatIso(end)}` : "girilmedi");

function nextYearName(years: YearData[]): string | undefined {
  const last = years.at(-1)?.name;
  if (!last) return undefined;
  const start = Number(last.slice(0, 4)) + 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

function YearRow({ year }: { year: YearData }) {
  return (
    <details className="group py-4 first:pt-0 last:pb-0">
      <summary className="grid cursor-pointer list-none gap-x-4 gap-y-1 sm:grid-cols-[6rem_1fr_1fr_auto] sm:items-center [&::-webkit-details-marker]:hidden">
        <span className="text-lg font-bold">{year.name}</span>
        <span>
          <span className="block text-sm text-ink-500">Bütünleme</span>
          {range(year.springMakeupStart, year.springMakeupEnd)}
        </span>
        <span>
          <span className="block text-sm text-ink-500">Sonraki güz</span>
          {year.nextFallStart ? formatIso(year.nextFallStart) : <Chip tone="wait">Girilmedi</Chip>}
        </span>
        <span className="font-semibold text-brand-800">
          <span className="group-open:hidden">Düzenle</span>
          <span className="hidden group-open:inline">Kapat</span>
        </span>
      </summary>
      <div className="mt-4 space-y-4 rounded-lg bg-ink-50 p-4 sm:p-5">
        <YearForm year={year} />
        <RemoveYear name={year.name} />
      </div>
    </details>
  );
}

function Holidays({ holidays }: { holidays: HolidayData[] }) {
  const byYear = new Map<string, HolidayData[]>();
  for (const h of holidays) byYear.set(h.start.slice(0, 4), [...(byYear.get(h.start.slice(0, 4)) ?? []), h]);
  const thisYear = todayIsoInTurkey().slice(0, 4);
  return (
    <div className="space-y-3">
      {[...byYear.entries()].reverse().map(([year, list]) => (
        <details key={year} open={year >= thisYear} className="rounded-lg bg-ink-50 p-4">
          <summary className="cursor-pointer font-bold">{year} ({list.length} tatil)</summary>
          <ul className="mt-3 divide-y divide-ink-200">
            {list.map((h) => (
              <li key={`${h.name}-${h.start}`} className="py-2">
                <details>
                  <summary className="flex min-h-10 cursor-pointer list-none flex-wrap items-center justify-between gap-x-4 [&::-webkit-details-marker]:hidden">
                    <span className="font-medium">{h.name}</span>
                    <span className="text-ink-600">{holidayRange(h)}</span>
                  </summary>
                  <div className="mt-3 space-y-4 rounded-lg bg-white p-4">
                    <HolidayForm holiday={h} />
                    <RemoveHoliday holiday={h} />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}

async function CalendarEditor() {
  const user = await requireUser(["COMMISSION"]);
  const [published, draft] = await Promise.all([
    loadPublishedCalendar(user.unitId),
    prisma.calendarDraft.findUnique({ where: { unitId: user.unitId }, include: { updatedBy: { select: { name: true } } } }),
  ]);
  const data = (draft?.data as CalendarData | undefined) ?? published;
  const changes = draft ? calendarDiff(published, data) : [];
  const warnings = calendarWarnings(data, todayIsoInTurkey());
  const waiting = await applicationsWaitingForCalendar(user.unitId, published);
  return (
    <div className="space-y-6">
      <div className={draft ? "space-y-4 rounded-2xl bg-wait-200 p-5 text-wait-950 sm:p-7" : ""}>
        {draft && (
          <>
            <div>
              <h2 className="text-xl font-bold">Yayımlanmamış {changes.length} değişiklik var</h2>
              <p className="mt-1">
                Son düzenleyen {draft.updatedBy?.name ?? "bilinmiyor"}, {formatDateTime(draft.updatedAt)}. Onaylanana kadar denetim eski takvimi kullanır.
              </p>
            </div>
            <ul className="list-disc space-y-1 pl-5">
              {changes.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </>
        )}
        <DraftDecision revision={draft?.revision ?? null} />
      </div>

      {warnings.map((w) => (
        <Notice key={w} tone="error">{w}</Notice>
      ))}

      {waiting.length > 0 && (
        <Card title="Takvim eksik olduğu için dönen başvurular">
          <p className="mb-2 text-ink-600">Takvim artık tamam. Yeniden denetlersen öğrencinin belgeyi tekrar yüklemesi gerekmez.</p>
          <ul className="divide-y divide-ink-100">
            {waiting.map((w) => (
              <li key={w.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span>
                  <Link href={`/komisyon/basvurular/${w.id}`} className="font-semibold text-brand-800 hover:underline">{w.name}</Link>
                  <span className="block text-sm text-ink-500">{[w.studentNumber, w.companyName].filter(Boolean).join(", ")}</span>
                </span>
                <Recheck internshipId={w.id} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title="Eğitim yılları">
        <div className="divide-y divide-ink-100">
          {[...data.years].reverse().map((y) => (
            <YearRow key={y.name} year={y} />
          ))}
        </div>
        <details className="mt-5 rounded-lg bg-ink-50 p-4 sm:p-5">
          <summary className="cursor-pointer font-bold">Yeni eğitim yılı ekle</summary>
          <div className="mt-4">
            <YearForm suggestedName={nextYearName(data.years)} />
          </div>
        </details>
      </Card>

      <Card title="Resmî ve dinî tatiller">
        <Holidays holidays={data.holidays} />
        <details className="mt-3 rounded-lg bg-ink-50 p-4 sm:p-5">
          <summary className="cursor-pointer font-bold">Yeni tatil ekle</summary>
          <div className="mt-4">
            <HolidayForm />
          </div>
        </details>
      </Card>

      <p className="text-ink-600">
        Başvuru dönemleri ve defter teslim tarihi <Link href="/komisyon/bilgi-merkezi" className="font-semibold text-brand-800 hover:underline">İçerik</Link> sayfasında.
      </p>
    </div>
  );
}

export default function CalendarPage() {
  return (
    <>
      <PageTitle subtitle="Staj tarihleri bu takvime göre denetlenir. Değişiklikler, sen onaylayana kadar taslakta kalır.">Akademik takvim</PageTitle>
      <Suspense fallback={<Loading />}>
        <CalendarEditor />
      </Suspense>
    </>
  );
}

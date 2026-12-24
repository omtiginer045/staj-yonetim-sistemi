// Ana sayfa: sistemin ne yaptığı (örnek form), 17 adımlık süreç, tarih hesaplayıcı ve başvuru dönemleri.
import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { demoGiris } from "@/app/eylemler/giris";
import { DateCalculator } from "@/app/bilgi-merkezi/hesaplayici";
import { PublicHeader } from "@/components/kabuk";
import { SampleForm } from "@/components/ornek-form";
import { Loading } from "@/components/ui";
import { periodText, stepPhases } from "@/lib/bilgi-merkezi";
import { loadInfoCenter, viewerUnitId } from "@/lib/bilgi-merkezi-veri";
import { isDemoMode } from "@/lib/ortam";
import { loadCalendar } from "@/lib/takvim";

const DEMO_ROLES = [
  ["STUDENT", "Öğrenci"],
  ["COMMISSION", "Komisyon"],
  ["ADVISOR", "Danışman"],
] as const;

const PHASE_STYLE = ["bg-white text-navy", "bg-brand-700 text-white", "bg-navy text-white", "bg-wait-200 text-wait-950"];
const HEADING = "text-3xl font-bold sm:text-4xl";

async function LiveInfo() {
  await io();
  const unitId = await viewerUnitId(null);
  if (!unitId) return null;
  const [data, calendar] = await Promise.all([loadInfoCenter(unitId), loadCalendar(unitId)]);
  const phases = stepPhases(data.steps);
  return (
    <div className="mx-auto max-w-6xl space-y-14 px-4 py-14 sm:px-6 sm:py-16">
      {data.steps.length > 0 && (
        <section>
          <h2 className={HEADING}>Baştan sona {data.steps.length} adım</h2>
          <p className="mt-2 text-lg text-ink-600">Bir adıma tıkla, ne yapman gerektiğini oku.</p>
          <div className="mt-8 grid gap-x-3 gap-y-7 xl:flex">
            {phases.map((phase, i) => (
              <div key={phase.name} className="min-w-0" style={{ flex: Math.max(phase.steps.length, 1.6) }}>
                <h3 className="mb-3 font-bold">{phase.name}</h3>
                <ol className="grid grid-cols-4 gap-x-1 gap-y-3 sm:grid-cols-7 xl:flex">
                  {phase.steps.map((s) => (
                    <li key={s.number} className="min-w-0 flex-1">
                      <Link href={`/bilgi-merkezi#adim-${s.number}`} title={s.title} className="group block rounded-md">
                        <span className={`grid h-12 place-items-center rounded-md text-lg font-bold group-hover:outline-2 group-hover:outline-offset-2 group-hover:outline-brand-700 ${PHASE_STYLE[i % PHASE_STYLE.length]}`}>{s.number}</span>
                        <span className="mt-2 block text-[0.8rem] leading-tight font-medium">{s.tag}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </section>
      )}
      <div className="grid items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
        <section className="rounded-2xl bg-white p-5 sm:p-8">
          <h2 className={`mb-4 ${HEADING}`}>Stajın ne zaman biter?</h2>
          <DateCalculator calendar={calendar} defaultWorkdays={data.settings.workdays} />
        </section>
        <section className="rounded-2xl bg-wait-200 p-5 text-wait-950 sm:p-8">
          <h2 className={HEADING}>Başvuru dönemleri</h2>
          <dl className="mt-5 space-y-4 text-lg [&_dt]:font-bold">
            <div><dt>Yaz stajı</dt><dd>{periodText(data.settings.summer)}</dd></div>
            <div><dt>Dönem içi staj</dt><dd>Her ayın {data.settings.termLastDay}. gününe kadar, {data.settings.termLastDay}. gün dahil</dd></div>
            <div><dt>En geç teslim</dt><dd>Staj başlamadan 20 gün önce</dd></div>
          </dl>
        </section>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <header className="bg-navy text-white">
        <PublicHeader />
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-6 pb-12 sm:px-6 sm:pb-16 lg:grid-cols-2 lg:gap-14 lg:pt-8">
          <div>
            <h1 className="text-[2.35rem] leading-[1.04] font-extrabold sm:text-6xl lg:text-5xl xl:text-[3.6rem]">Staj formundaki hatayı firmaya dönmeden bul</h1>
            <p className="mt-6 max-w-xl text-lg text-navy-text sm:text-xl">
              EK-1&apos;ini yükle, yapay zekâ bütün maddeleri yaklaşık yarım dakikada kontrol etsin. Komisyon onayından not girişine kadar her şeyi buradan izle.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link href="/panel" className="inline-flex min-h-12 items-center justify-center rounded-lg bg-wait-200 px-6 font-bold text-wait-950 hover:bg-wait-100 focus-visible:outline-white">
                Başvuruya başla
              </Link>
              <Link href="/bilgi-merkezi" className="inline-flex min-h-12 items-center justify-center rounded-lg px-6 font-bold ring-[1.5px] ring-navy-text/60 ring-inset hover:bg-white/10 focus-visible:outline-white">
                Bilgi Merkezi&apos;ni aç
              </Link>
            </div>
            {isDemoMode() && (
              <div className="mt-8 text-navy-text">
                <p>Hesap açmadan dene:</p>
                <div className="flex flex-wrap gap-x-5">
                  {DEMO_ROLES.map(([role, label]) => (
                    <form key={role} action={demoGiris}>
                      <input type="hidden" name="role" value={role} />
                      <button type="submit" className="min-h-11 font-bold text-white underline underline-offset-4 hover:decoration-2 focus-visible:outline-white">{label}</button>
                    </form>
                  ))}
                </div>
              </div>
            )}
          </div>
          <SampleForm />
        </div>
      </header>
      <main className="min-h-60">
        <Suspense fallback={<Loading />}>
          <LiveInfo />
        </Suspense>
      </main>
    </>
  );
}

// Başvuru dönemleri ve duyurular (GR-07). Dönemler ayarlardan, duyurular komisyonun girdiği kayıtlardan gelir.
import { Card } from "@/components/ui";
import { periodText } from "@/lib/bilgi-merkezi";
import { formatIso } from "@/lib/is-gunu";
import type { InfoSettings } from "@/lib/bilgi-merkezi-veri";

type Announcement = { id: string; title: string; body: string; createdAt: Date };

/** Bugünün tarihi Türkiye saatine göre (YYYY-MM-DD). */
function todayInTurkey(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
}

function OpenBadge({ open }: { open: boolean }) {
  return (
    <span className={`rounded-md px-2 py-0.5 text-sm font-semibold ${open ? "bg-ok-100 text-ok-800" : "bg-ink-100 text-ink-600"}`}>
      {open ? "Şu an açık" : "Şu an kapalı"}
    </span>
  );
}

export function Announcements({ settings, announcements }: { settings: InfoSettings; announcements: Announcement[] }) {
  const today = todayInTurkey();
  const monthDay = today.slice(5);
  const summerOpen = settings.summer.start <= monthDay && monthDay <= settings.summer.end;
  const termOpen = Number(today.slice(8)) <= settings.termLastDay;
  return (
    <Card title="Başvuru dönemleri ve duyurular">
      <dl className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg bg-ink-50 p-4">
          <dt className="flex flex-wrap items-center gap-2 font-semibold text-ink-900">
            Yaz stajı başvurusu <OpenBadge open={summerOpen} />
          </dt>
          <dd className="mt-1 text-ink-700">{periodText(settings.summer)}</dd>
        </div>
        <div className="rounded-lg bg-ink-50 p-4">
          <dt className="flex flex-wrap items-center gap-2 font-semibold text-ink-900">
            Dönem içi staj başvurusu <OpenBadge open={termOpen} />
          </dt>
          <dd className="mt-1 text-ink-700">
            Her ayın {settings.termLastDay}. gününe kadar ({settings.termLastDay}. gün dahil)
          </dd>
        </div>
        {settings.logbookDeadline && settings.logbookDeadline >= today && (
          <div className="rounded-lg bg-ink-50 p-4 sm:col-span-2">
            <dt className="font-semibold text-ink-900">Defter ve sicil fişi son teslim</dt>
            <dd className="mt-1 text-ink-700">{formatIso(settings.logbookDeadline)}</dd>
          </div>
        )}
      </dl>
      {announcements.length > 0 && (
        <ul className="mt-5 space-y-3">
          {announcements.map((a) => (
            <li key={a.id} className="rounded-lg bg-wait-200 px-4 py-3">
              <p className="font-semibold text-ink-900">{a.title}</p>
              <p className="mt-1 whitespace-pre-line text-sm text-ink-700">{a.body}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

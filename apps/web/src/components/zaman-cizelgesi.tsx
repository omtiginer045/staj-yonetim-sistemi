// GR-71: başvurunun geçtiği bütün aşamalar tarihleriyle (status_history). Öğrenci sayfası kullanır; komisyon
// ekranı (11. adım) da aynı bileşeni kullanabilir.
import type { InternshipStatus, Role } from "@/generated/prisma/enums";
import { STATUS_NAMES } from "@/lib/durumlar";
import { formatDateTime } from "@/lib/tarih";

export type TimelineEntry = {
  id: string;
  toStatus: InternshipStatus;
  note: string | null;
  createdAt: Date;
  changedBy: { id: string; role: Role } | null;
};

const ACTORS: Record<Role, string> = { STUDENT: "Öğrenci", COMMISSION: "Komisyon", ADVISOR: "Danışman" };

function actorLabel(entry: TimelineEntry, viewerId: string): string {
  if (!entry.changedBy) return "Sistem";
  if (entry.changedBy.id === viewerId) return "Siz";
  return ACTORS[entry.changedBy.role];
}

export function Timeline({ entries, viewerId }: { entries: TimelineEntry[]; viewerId: string }) {
  if (!entries.length) return <p className="text-sm text-slate-600">Henüz kayıt yok.</p>;
  return (
    <ol className="relative space-y-4 border-l-2 border-slate-200 pl-5">
      {entries.map((e, index) => {
        const last = index === entries.length - 1;
        return (
          <li key={e.id} className="relative">
            <span
              aria-hidden
              className={`absolute -left-[1.6rem] top-1.5 h-3 w-3 rounded-full border-2 border-white ${last ? "bg-teal-700" : "bg-slate-400"}`}
            />
            <p className="text-sm">
              <span className={`font-semibold ${last ? "text-teal-900" : "text-slate-900"}`}>{STATUS_NAMES[e.toStatus]}</span>
              {last && <span className="ml-2 rounded bg-teal-50 px-1.5 py-0.5 text-xs text-teal-900">şu an</span>}
            </p>
            <p className="text-xs text-slate-500">
              <time dateTime={e.createdAt.toISOString()}>{formatDateTime(e.createdAt)}</time> · {actorLabel(e, viewerId)}
            </p>
            {e.note && <p className="mt-1 text-sm text-slate-700">{e.note}</p>}
          </li>
        );
      })}
    </ol>
  );
}

// Staj Yönergesi ve Staj El Kitabı (GR-06). Geniş ekranda sayfa içinde okunur; telefonda gömülü PDF
// görünmediği için yeni sekmede açma bağlantısı her zaman vardır.
import { Card } from "@/components/ui";

function Pdf({ title, url }: { title: string; url: string | null }) {
  if (!url) return <p className="text-slate-600">{title}: adres henüz girilmedi.</p>;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-slate-900">{title}</h3>
        <a href={url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-teal-800 underline-offset-2 hover:underline">
          Yeni sekmede aç ↗
        </a>
      </div>
      <iframe src={url} title={title} loading="lazy" className="hidden h-[70vh] w-full rounded-lg border border-slate-200 md:block" />
    </div>
  );
}

export function Resources({ yonerge, elKitabi }: { yonerge: string | null; elKitabi: string | null }) {
  return (
    <Card title="Staj Yönergesi ve El Kitabı">
      <div className="space-y-6">
        <Pdf title="Staj Yönergesi" url={yonerge} />
        <Pdf title="Staj El Kitabı" url={elKitabi} />
      </div>
    </Card>
  );
}

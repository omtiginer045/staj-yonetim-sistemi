// Ana sayfadaki tanıtım: EK-1'in firma bölümü ve kaşe kutusu, bulunan iki hatayla. Sabit ve sahtedir; hiçbir
// öğrencinin belgesi gösterilmez, kişisel alanlar (TC, ad) bilerek yoktur.
const CELL = "border border-ink-300 px-3 py-2.5";

function Row({ label, value, wrong = false }: { label: string; value: string; wrong?: boolean }) {
  return (
    <tr className={wrong ? "outline-3 -outline-offset-2 outline-fix-500" : ""}>
      <th scope="row" className={`${CELL} w-[34%] bg-ink-100 text-left font-semibold`}>{label}</th>
      <td className={`${CELL} bg-white`}>
        <span className="flex items-center justify-between gap-2">
          <span className={wrong ? "font-semibold" : ""}>{value}</span>
          {!wrong && <span className="font-bold text-ok-700" aria-label="doğru">✓</span>}
        </span>
      </td>
    </tr>
  );
}

function Finding({ item, children }: { item: number; children: string }) {
  return (
    <p className="rounded-b-md bg-fix-100 px-3 py-2.5 text-fix-900">
      <b>Madde {item}:</b> {children}
    </p>
  );
}

export function SampleForm() {
  return (
    <figure aria-label="Örnek belge: EK-1 denetiminin bulduğu iki hata" className="space-y-3 rounded-md bg-white p-4 text-[0.95rem] text-ink-900 sm:p-7 sm:text-base">
      <figcaption className="flex items-center justify-between gap-3 border-b-2 border-ink-900 pb-3">
        <span className="font-bold sm:text-lg">EK-1 Staj Kabul Formu</span>
        <span className="shrink-0 rounded-md bg-ink-100 px-2.5 py-1 text-sm font-semibold text-ink-700">Örnek belge</span>
      </figcaption>
      <p className="font-bold">Staj yapılan yerin</p>
      <div>
        <table className="w-full border-collapse">
          <tbody>
            <Row label="Adı" value="Hayal Elektronik Ltd. Şti." />
            <Row label="Faaliyet alanı" value="Elektronik kart tasarımı" />
            <Row label="Telefon no" value="612 1400" wrong />
          </tbody>
        </table>
        <Finding item={7}>kısa numara. 10 haneli numara yazılmalı.</Finding>
      </div>
      <table className="w-full border-collapse">
        <tbody>
          <Row label="Staj tarihleri" value="20.07.2026 – 14.08.2026" />
          <Row label="Gün sayısı" value="20 iş günü" />
        </tbody>
      </table>
      <div>
        <div className="flex h-28 justify-between gap-2 border-3 border-fix-500 px-3 py-2.5 font-semibold">
          <span className="shrink-0">İmza / Kaşe</span>
          <div className="mr-1 -rotate-4 self-center border-[2.5px] border-brand-600 px-3 py-1.5 text-center text-xs leading-snug text-brand-600 opacity-85 sm:mr-8 sm:px-4 sm:text-sm">
            <b className="block sm:text-base">Hayal Elektronik Ltd. Şti.</b>
            Kurgu OSB 5. Cad. No: 7<br />
            Sincan / Ankara
          </div>
        </div>
        <Finding item={20}>kaşe var, yetkili imzası yok.</Finding>
      </div>
    </figure>
  );
}

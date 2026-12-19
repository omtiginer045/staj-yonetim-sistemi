import Link from "next/link";

export default function Home() {
  return (
    <div className="py-10 sm:py-16">
      <p className="text-sm font-semibold text-teal-700">Balıkesir Üniversitesi · Bilgisayar Mühendisliği</p>
      <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Staj Yönetim Sistemi</h1>
      <p className="mt-4 max-w-2xl text-lg text-slate-600">
        Staj başvurusu, yapay zekâ ile evrak denetimi ve staj takibi tek bir yerde.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/bilgi-merkezi" className="inline-flex min-h-11 items-center rounded-lg bg-teal-700 px-5 font-semibold text-white hover:bg-teal-800">
          Staj Bilgi Merkezi
        </Link>
        <Link href="/panel" className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-5 font-semibold text-slate-800 hover:bg-slate-50">
          Panele git
        </Link>
        <Link href="/giris" className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-5 font-semibold text-slate-800 hover:bg-slate-50">
          Giriş yap
        </Link>
      </div>
      <p className="mt-10 inline-block rounded-full border border-slate-300 px-4 py-1 text-sm text-slate-600">Yapım aşamasında</p>
    </div>
  );
}

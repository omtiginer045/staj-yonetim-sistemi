export default function Home() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-6 text-slate-900">
      <div className="max-w-xl">
        <p className="text-sm font-semibold text-teal-700">
          Balıkesir Üniversitesi · Bilgisayar Mühendisliği
        </p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Staj Yönetim Sistemi</h1>
        <p className="mt-4 text-lg text-slate-600">
          Staj başvurusu, yapay zekâ ile evrak denetimi ve staj takibi tek bir yerde.
        </p>
        <p className="mt-6 inline-block rounded-full border border-slate-300 px-4 py-1 text-sm text-slate-600">
          Yapım aşamasında
        </p>
      </div>
    </main>
  );
}

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { card } from "@/components/ui";
import { requireGuru, getGuruScope } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { mapelMeta } from "@/lib/mapel";
import { detikLatihan } from "@/lib/waktu";

const w = (n: number) => String(n).padStart(2, "0");

const tanggal = (d: Date) =>
  d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export default async function RiwayatSiswa({
  params,
  searchParams,
}: {
  params: Promise<{ siswaId: string }>;
  searchParams: Promise<{ mapel?: string }>;
}) {
  const guru = await requireGuru();
  const scope = await getGuruScope(guru);
  const { siswaId } = await params;
  const { mapel: mapelSlug } = await searchParams;

  const siswa = await prisma.user.findFirst({
    where: { id: siswaId, role: "SISWA" },
    select: { id: true, nama: true, kelas: true },
  });
  if (!siswa) notFound();

  if (scope && siswa.kelas && !scope.kelasList.includes(siswa.kelas)) {
    redirect("/guru/rekap");
  }

  const latihan = await prisma.latihan.findMany({
    where: {
      siswaId: siswa.id,
      selesai: { not: null },
      jawaban: { some: {} },
      ...(scope ? { mapelId: { in: scope.mapelIds } } : {}),
    },
    orderBy: { selesai: "desc" },
    select: {
      id: true,
      mulai: true,
      selesai: true,
      mapel: { select: { slug: true, nama: true } },
      paket: { select: { judul: true, durasiMenit: true } },
      jawaban: { select: { benar: true } },
    },
  });

  const perMapel = new Map<
    string,
    { slug: string; nama: string; jumlah: number }
  >();
  for (const l of latihan) {
    const item = perMapel.get(l.mapel.slug) ?? {
      slug: l.mapel.slug,
      nama: l.mapel.nama,
      jumlah: 0,
    };
    item.jumlah += 1;
    perMapel.set(l.mapel.slug, item);
  }

  const header = (
    <div
      className={`${card} flex flex-wrap items-center justify-between gap-4 p-5`}
    >
      <div>
        <h1 className="text-[22px] font-bold leading-[30px] text-ink">
          Riwayat · {siswa.nama}
        </h1>
        <p className="text-sm text-muted">
          {siswa.kelas ? `Kelas ${siswa.kelas}` : "Kelas belum diisi"} ·{" "}
          {latihan.length} latihan selesai
        </p>
      </div>
      <Link
        href={mapelSlug ? `/guru/rekap/${siswa.id}` : "/guru/rekap"}
        className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
      >
        {mapelSlug ? "← Semua Mapel" : "← Rekap Nilai"}
      </Link>
    </div>
  );

  if (!mapelSlug) {
    return (
      <>
        {header}
        {perMapel.size === 0 ? (
          <div
            className={`${card} mt-5 px-5 py-10 text-center text-sm text-muted`}
          >
            Siswa ini belum menyelesaikan latihan.
          </div>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[...perMapel.values()].map((m) => {
              const meta = mapelMeta(m.slug);
              return (
                <Link
                  key={m.slug}
                  href={`/guru/rekap/${siswa.id}?mapel=${m.slug}`}
                  className={`${card} mapel-card flex flex-col p-6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus`}
                >
                  <div
                    aria-hidden="true"
                    className="mapel-card-icon grid h-16 w-16 place-items-center rounded-2xl text-3xl"
                    style={{ background: meta.bg }}
                  >
                    {meta.icon}
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-ink">{m.nama}</h2>
                  <p
                    className="mt-3 text-sm font-semibold"
                    style={{ color: meta.color }}
                  >
                    {m.jumlah} latihan selesai
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </>
    );
  }

  const latihanMapel = latihan.filter((l) => l.mapel.slug === mapelSlug);
  const namaMapel = latihanMapel[0]?.mapel.nama, meta = mapelMeta(mapelSlug);
  return (
    <>
      {header}
      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {latihanMapel.map((l) => {
          const ok = l.jawaban.filter((j) => j.benar).length;
          const total = l.jawaban.length;
          const persen = total > 0 ? Math.round((ok / total) * 100) : 0;
          const detik = l.selesai
            ? detikLatihan(l.mulai, l.selesai, l.paket?.durasiMenit)
            : 0;
          return (
            <article key={l.id} className={`${card} mapel-card flex flex-col p-5`}>
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-lg"
                  style={{ background: meta.bg }}
                >
                  {meta.icon}
                </span>
                <div className="min-w-0">
                  <h2 className="truncate font-bold text-ink">
                    {l.paket?.judul ?? namaMapel}
                  </h2>
                  <p className="text-xs text-muted">{namaMapel}</p>
                </div>
              </div>
              <p className="mt-3 text-xs text-muted">
                {tanggal(l.selesai ?? l.mulai)} · waktu{" "}
                {w(Math.floor(detik / 60))}:{w(detik % 60)}
              </p>
              <div className="mt-3 flex items-end justify-between">
                <div>
                  <p className="text-2xl font-extrabold leading-none text-ink">
                    {persen}
                    <span className="text-sm font-bold text-muted">%</span>
                  </p>
                  <p className="text-xs text-muted">
                    {ok}/{total} benar
                  </p>
                </div>
                <Link
                  href={`/guru/rekap/${siswa.id}/latihan/${l.id}`}
                  className="min-h-11 rounded border border-line bg-surface px-4 py-2 text-sm font-semibold text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
                >
                  Lihat pembahasan
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

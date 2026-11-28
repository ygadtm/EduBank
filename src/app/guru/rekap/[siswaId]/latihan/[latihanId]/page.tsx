import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { card } from "@/components/ui";
import { requireGuru, getGuruScope } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { mapelMeta } from "@/lib/mapel";
import { urutkanJawaban } from "@/lib/urutan-jawaban";
import { detikLatihan } from "@/lib/waktu";

const w = (n: number) => String(n).padStart(2, "0");

export default async function PembahasanSiswa({
  params,
}: {
  params: Promise<{ siswaId: string; latihanId: string }>;
}) {
  const guru = await requireGuru();
  const scope = await getGuruScope(guru);
  const { siswaId, latihanId } = await params;

  const latihan = await prisma.latihan.findFirst({
    where: {
      id: latihanId,
      siswaId,
      selesai: { not: null },
      jawaban: { some: {} },
      ...(scope ? { mapelId: { in: scope.mapelIds } } : {}),
    },
    include: {
      siswa: { select: { id: true, nama: true, kelas: true } },
      mapel: true,
      paket: { select: { judul: true, durasiMenit: true } },
      soal: { select: { soalId: true, urutan: true } },
      jawaban: {
        include: {
          pilihan: true,
          soal: {
            include: { pilihan: { orderBy: { urutan: "asc" } } },
          },
        },
      },
    },
  });

  if (!latihan) notFound();
  if (scope && latihan.siswa.kelas && !scope.kelasList.includes(latihan.siswa.kelas)) {
    redirect("/guru/rekap");
  }

  const jawaban = urutkanJawaban(latihan.jawaban, latihan.soal);
  const ok = jawaban.filter((j) => j.benar).length;
  const total = jawaban.length;
  const persen = total > 0 ? Math.round((ok / total) * 100) : 0;
  const detik = latihan.selesai
    ? detikLatihan(latihan.mulai, latihan.selesai, latihan.paket?.durasiMenit)
    : 0;
  const meta = mapelMeta(latihan.mapel.slug);

  return (
    <>
      <div className={`${card} flex flex-wrap items-center justify-between gap-4 p-5`}>
        <div>
          <p className="text-sm font-semibold" style={{ color: meta.color }}>
            <span aria-hidden="true">{meta.icon}</span> {latihan.mapel.nama}
          </p>
          <h1 className="mt-1 text-[22px] font-bold leading-[30px] text-ink">
            {latihan.paket?.judul ?? latihan.mapel.nama}
          </h1>
          <p className="text-sm text-muted">
            {latihan.siswa.nama} · {ok}/{total} benar · waktu{" "}
            {w(Math.floor(detik / 60))}:{w(detik % 60)}
          </p>
        </div>
        <Link
          href={`/guru/rekap/${latihan.siswa.id}?mapel=${latihan.mapel.slug}`}
          prefetch={false}
          className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
        >
          ← Semua Latihan
        </Link>
      </div>

      <div className={`${card} mt-5 flex items-center justify-between p-5`}>
        <span className="text-sm font-semibold text-muted">Nilai</span>
        <span className="text-[32px] font-extrabold leading-none text-ink">
          {persen}
          <span className="text-base font-bold text-muted">%</span>
        </span>
      </div>

      <h2 className="mt-8 text-lg font-bold text-ink">Review Jawaban</h2>
      <div className="mt-3 space-y-3">
        {jawaban.map((j, k) => {
          const benar = j.soal.pilihan.find((p) => p.benar);
          return (
            <div key={j.id} className={`${card} p-5`}>
              <p className="font-bold text-ink">
                {j.benar ? "✅" : "❌"} {k + 1}. {j.soal.teks}
              </p>
              <p
                className={`mt-2 text-sm ${j.benar ? "text-success" : "text-danger"}`}
              >
                Jawaban siswa: {j.pilihan?.teks ?? "Belum dijawab"}
              </p>
              {!j.benar && (
                <p className="text-sm text-success">
                  Jawaban benar: {benar?.teks ?? "-"}
                </p>
              )}
              <p className="mt-2 rounded border border-line bg-paper p-3 text-sm text-muted">
                <span className="font-semibold text-ink">Pembahasan:</span>{" "}
                {j.soal.pembahasan ?? "Tidak ada pembahasan."}
              </p>
            </div>
          );
        })}
      </div>
    </>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { card } from "@/components/ui";
import { requireSiswa } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { mapelMeta } from "@/lib/mapel";
import { urutkanJawaban } from "@/lib/urutan-jawaban";
import { detikLatihan } from "@/lib/waktu";

const pesan = [
  "Jangan menyerah, ayo coba lagi!",
  "Bagus, terus berlatih ya!",
  "Hebat! Sedikit lagi sempurna!",
  "Luar biasa! Nilai sempurna!",
];
const w = (n: number) => String(n).padStart(2, "0");

const tanggal = (d: Date) =>
  d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

function DaftarMapel({
  mapels,
}: {
  mapels: { slug: string; nama: string; jumlah: number }[];
}) {
  return (
    <>
      <h1 className="text-[22px] font-bold leading-[30px] text-ink">
        Riwayat Latihan
      </h1>
      <p className="mt-1 text-sm text-muted">
        Pilih mata pelajaran untuk melihat latihan yang sudah kamu kerjakan.
      </p>
      {mapels.length === 0 ? (
        <div className={`${card} mt-5 px-5 py-10 text-center text-sm text-muted`}>
          Belum ada latihan yang selesai.{" "}
          <Link href="/siswa/bank-soal" className="font-semibold text-accent underline-offset-2 hover:underline">
            Mulai kerjakan sekarang.
          </Link>
        </div>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {mapels.map((m) => {
            const meta = mapelMeta(m.slug);
            return (
              <Link
                key={m.slug}
                href={`/siswa/hasil-latihan?mapel=${m.slug}`}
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
                <p className="mt-3 text-sm font-semibold" style={{ color: meta.color }}>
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

function DaftarRiwayat({
  latihan,
  mapelNama,
}: {
  latihan: {
    id: string;
    mulai: Date;
    selesai: Date | null;
    mapel: { slug: string; nama: string };
    paket: { judul: string } | null;
    jawaban: { benar: boolean }[];
  }[];
  mapelNama?: string;
}) {
  return (
    <>
      <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold leading-[30px] text-ink">
            {mapelNama ? `Riwayat · ${mapelNama}` : "Riwayat Latihan"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            Lihat nilai dan pembahasan setiap latihan yang sudah kamu kerjakan.
          </p>
        </div>
        <Link
          href="/siswa/hasil-latihan"
          className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
        >
          ← Semua Mapel
        </Link>
      </div>
      {latihan.length === 0 ? (
        <div className={`${card} mx-auto mt-5 max-w-2xl px-5 py-10 text-center text-sm text-muted`}>
          Belum ada latihan selesai untuk mapel ini.{" "}
          <Link href="/siswa/bank-soal" className="font-semibold text-accent underline-offset-2 hover:underline">
            Mulai kerjakan sekarang.
          </Link>
        </div>
      ) : (
        <div className="mx-auto mt-5 max-w-2xl space-y-3">
          {latihan.map((l) => {
            const meta = mapelMeta(l.mapel.slug);
            const ok = l.jawaban.filter((j) => j.benar).length;
            const total = l.jawaban.length;
            const persen = total > 0 ? Math.round((ok / total) * 100) : 0;
            return (
              <article key={l.id} className={`${card} flex flex-wrap items-center gap-4 p-5`}>
                <span
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-[10px] text-xl"
                  style={{ background: meta.bg }}
                >
                  {meta.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-bold text-ink">
                    {l.paket?.judul ?? l.mapel.nama}
                  </h2>
                  <p className="text-xs text-muted">
                    {l.mapel.nama} · {tanggal(l.selesai ?? l.mulai)}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-extrabold leading-none text-ink">
                    {persen}
                    <span className="text-sm font-bold text-muted">%</span>
                  </p>
                  <p className="text-xs text-muted">
                    {ok}/{total} benar
                  </p>
                </div>
                <Link
                  href={`/siswa/hasil-latihan?id=${l.id}`}
                  className="min-h-11 rounded border border-line bg-surface px-4 py-2 text-sm font-semibold text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
                >
                  Lihat pembahasan
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}

export default async function HasilLatihan({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; mapel?: string }>;
}) {
  const user = await requireSiswa();
  const { id, mapel: mapelSlug } = await searchParams;

  if (!id) {
    const semua = await prisma.latihan.findMany({
      where: {
        siswaId: user.id,
        selesai: { not: null },
        jawaban: { some: {} },
      },
      orderBy: { selesai: "desc" },
      select: {
        id: true,
        mulai: true,
        selesai: true,
        mapel: { select: { slug: true, nama: true } },
        paket: { select: { judul: true } },
        jawaban: { select: { benar: true } },
      },
    });

    if (!mapelSlug) {
      const peta = new Map<string, { slug: string; nama: string; jumlah: number }>();
      for (const l of semua) {
        const item = peta.get(l.mapel.slug) ?? {
          slug: l.mapel.slug,
          nama: l.mapel.nama,
          jumlah: 0,
        };
        item.jumlah += 1;
        peta.set(l.mapel.slug, item);
      }
      return <DaftarMapel mapels={[...peta.values()]} />;
    }

    const latihanMapel = semua.filter((l) => l.mapel.slug === mapelSlug);
    return (
      <DaftarRiwayat
        latihan={latihanMapel}
        mapelNama={latihanMapel[0]?.mapel.nama}
      />
    );
  }

  const latihan = await prisma.latihan.findFirst({
    where: {
      siswaId: user.id,
      id,
      selesai: { not: null },
      jawaban: { some: {} },
    },
    include: {
      mapel: true,
      paket: { select: { id: true, durasiMenit: true } },
      soal: { select: { soalId: true, urutan: true } },
      jawaban: {
        include: {
          pilihan: true,
          soal: {
            include: {
              pilihan: { orderBy: { urutan: "asc" } },
            },
          },
        },
      },
    },
  });

  if (!latihan || !latihan.selesai) redirect("/siswa/hasil-latihan");

  const jawaban = urutkanJawaban(latihan.jawaban, latihan.soal);
  const ok = jawaban.filter((j) => j.benar).length;
  const total = jawaban.length;
  const persen = total > 0 ? Math.round((ok / total) * 100) : 0;
  const b =
    total > 0 && ok === total
      ? 3
      : ok >= Math.ceil(total * (2 / 3))
        ? 2
        : ok >= 1
          ? 1
          : 0;
  const detik = detikLatihan(
    latihan.mulai,
    latihan.selesai,
    latihan.paket?.durasiMenit,
  );
  const meta = mapelMeta(latihan.mapel.slug);
  const ringkas: [string, string | number][] = [
    ["Benar", ok],
    ["Salah", total - ok],
    ["Waktu", `${w(Math.floor(detik / 60))}:${w(detik % 60)}`],
  ];

  return (
    <>
      <section className={`${card} mx-auto max-w-2xl p-8 text-center`}>
        <p className="text-sm font-semibold" style={{ color: meta.color }}>
          <span aria-hidden="true">{meta.icon}</span> {latihan.mapel.nama}
        </p>
        <div className="my-5" aria-label={`${b} dari 3 bintang`}>
          <p className="text-[40px] font-extrabold leading-none text-ink">
            {persen}
            <span className="text-lg font-bold text-muted">%</span>
          </p>
          <div className="mt-3 flex justify-center gap-1.5" aria-hidden="true">
            {[0, 1, 2].map((n) => (
              <svg
                key={n}
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                strokeLinejoin="round"
                className={`h-7 w-7 ${
                  n < b
                    ? "fill-highlight stroke-highlight"
                    : "fill-transparent stroke-line"
                }`}
              >
                <path d="M12 3.2l2.7 5.5 6 .9-4.4 4.3 1 6-5.3-2.8-5.3 2.8 1-6-4.4-4.3 6-.9z" />
              </svg>
            ))}
          </div>
        </div>
        <h1 className="text-[22px] font-bold leading-[30px] text-ink">{pesan[b]}</h1>
        <p className="mt-1 text-muted">
          Kamu menjawab {ok} dari {total} soal dengan benar.
        </p>
        <div className="mt-6 grid grid-cols-3 gap-3">
          {ringkas.map(([l, v]) => (
            <div key={l} className="rounded-[10px] border border-line bg-paper p-4">
              <p className="text-xs font-semibold text-muted">{l}</p>
              <p className="mt-1 text-2xl font-bold text-ink">{v}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {latihan.paket && (
            <Link
              href={`/siswa/kerjakan-soal?paket=${latihan.paket.id}`}
              className="min-h-11 rounded px-6 py-3 text-sm font-semibold text-accent-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
              style={{ background: meta.color }}
            >
              Kerjakan Lagi
            </Link>
          )}
          <Link
            href={`/siswa/hasil-latihan?mapel=${latihan.mapel.slug}`}
            className="min-h-11 rounded border border-line bg-surface px-6 py-3 text-sm font-semibold text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
          >
            ← Riwayat
          </Link>
          <Link
            href="/siswa/bank-soal"
            className="min-h-11 rounded border border-line bg-surface px-6 py-3 text-sm font-semibold text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
          >
            Pilih Mapel Lain
          </Link>
        </div>
      </section>
      <h2 className="mx-auto mt-8 max-w-2xl text-lg font-bold text-ink">
        Review Jawaban
      </h2>
      <div className="mx-auto mt-3 max-w-2xl space-y-3">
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
                Jawabanmu: {j.pilihan?.teks ?? "Belum dijawab"}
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

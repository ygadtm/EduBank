"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  mulaiLatihan,
  selesaikanLatihan,
  simpanJawaban,
} from "@/lib/actions/latihan";
import { card } from "@/components/ui";

type Soal = {
  id: string;
  teks: string;
  pilihan: { id: string; teks: string }[];
};

type Mapel = {
  slug: string;
  nama: string;
  icon: string;
  color: string;
  bg: string;
};

const w = (n: number) => String(n).padStart(2, "0");

export default function Kuis({
  paketId,
  mapel,
  soal,
  jawabanAwal,
  detikAwal,
}: {
  paketId: string;
  mapel: Mapel;
  soal: Soal[];
  jawabanAwal: Record<string, string>;
  detikAwal: number;
}) {
  const router = useRouter();
  const [latihanId, setLatihanId] = useState<string | null>(null);
  const [i, setI] = useState(0);
  const [jawaban, setJawaban] = useState<Record<string, string>>(jawabanAwal);
  const [sisa, setSisa] = useState(detikAwal);
  const [error, setError] = useState("");
  const [mengumpul, setMengumpul] = useState(false);
  const mulaiRef = useRef(false);
  const selesaiRef = useRef(false);

  const q = soal[i];
  const terjawab = Object.keys(jawaban).length;
  const belum = soal.length - soal.filter((s) => jawaban[s.id]).length;

  useEffect(() => {
    if (mulaiRef.current) return;
    mulaiRef.current = true;
    mulaiLatihan(paketId)
      .then((hasil) => {
        if ("error" in hasil) setError(hasil.error);
        else setLatihanId(hasil.id);
      })
      .catch(() => setError("Gagal memulai latihan."));
  }, [paketId]);

  useEffect(() => {
    const timer = setInterval(() => setSisa((n) => n - 1), 1000);
    return () => clearInterval(timer);
  }, []);

  async function selesai() {
    if (selesaiRef.current) return;
    selesaiRef.current = true;
    setMengumpul(true);

    if (!latihanId) {
      router.push("/siswa/bank-soal");
      return;
    }

    const hasil = await selesaikanLatihan(latihanId);
    if ("error" in hasil) {
      setError(hasil.error);
      selesaiRef.current = false;
      setMengumpul(false);
      return;
    }
    router.push(`/siswa/hasil-latihan?id=${hasil.id}`);
  }

  useEffect(() => {
    if (sisa <= 0) void selesai();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- selesai cukup dipanggil saat sisa berubah; selesaiRef mencegah pemanggilan ganda
  }, [sisa]);

  async function pick(soalId: string, pilihanId: string) {
    if (!latihanId) return;
    setJawaban((prev) => ({ ...prev, [soalId]: pilihanId }));
    const hasil = await simpanJawaban(latihanId, soalId, pilihanId);
    if ("error" in hasil) setError(hasil.error);
  }

  function kumpulkan() {
    if (belum > 0) {
      const ok = window.confirm(
        `Masih ada ${belum} soal yang belum dijawab. Tetap kumpulkan?`,
      );
      if (!ok) return;
    }
    void selesai();
  }

  function warna(pilihanId: string) {
    return jawaban[q.id] === pilihanId
      ? "border-accent bg-accent/10"
      : "border-line bg-surface hover:border-accent/50";
  }

  return (
    <div className="min-h-screen bg-paper">
      <div className="mx-auto max-w-2xl p-4 md:py-8">
        <div className="flex items-center justify-between">
          <Link
            href="/siswa/bank-soal"
            className="min-h-11 rounded px-2 py-2 text-sm font-semibold text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
          >
            Keluar
          </Link>
          <b className="rounded border border-line bg-surface px-4 py-1.5 text-sm text-ink">
            Sisa waktu {w(Math.max(0, Math.floor(sisa / 60)))}:
            {w(Math.max(0, sisa % 60))}
          </b>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <span
            className="grid h-10 w-10 place-items-center rounded border border-line text-xl"
            style={{ background: mapel.bg }}
          >
            {mapel.icon}
          </span>
          <div>
            <h1 className="font-bold text-ink">{mapel.nama}</h1>
            <p className="text-xs text-muted">
              Soal {i + 1} dari {soal.length} · {terjawab} terjawab
            </p>
          </div>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${((i + 1) / soal.length) * 100}%`,
              background: mapel.color,
            }}
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {soal.map((s, k) => {
            const aktif = k === i;
            const dijawab = !!jawaban[s.id];
            return (
              <button
                key={s.id}
                onClick={() => setI(k)}
                aria-current={aktif ? "step" : undefined}
                aria-label={`Soal ${k + 1}${dijawab ? " terjawab" : " belum dijawab"}`}
                className={`grid h-9 w-9 place-items-center rounded text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus ${
                  dijawab
                    ? "bg-accent text-accent-ink"
                    : "border border-line bg-surface text-muted"
                } ${aktif ? "ring-2 ring-focus ring-offset-1" : ""}`}
              >
                {k + 1}
              </button>
            );
          })}
        </div>
        {error && (
          <p className="mt-4 rounded border border-danger/30 bg-danger/10 px-4 py-3 text-sm font-semibold text-danger">
            {error}
          </p>
        )}
        {!latihanId && !error && (
          <p className="mt-4 text-sm font-semibold text-muted">
            Menyiapkan latihan...
          </p>
        )}
        <div className={`${card} mt-5 p-6`}>
          <p className="text-lg font-bold leading-relaxed text-ink">{q.teks}</p>
          <div className="mt-5 grid gap-3">
            {q.pilihan.map((o, k) => (
              <button
                key={o.id}
                onClick={() => pick(q.id, o.id)}
                disabled={!latihanId || mengumpul}
                className={`min-h-11 rounded-[10px] border-2 p-4 text-left font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-default ${warna(o.id)}`}
              >
                <span className="mr-2 text-muted">{"ABCD"[k]}.</span>
                {o.teks}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4 flex gap-3">
          <button
            onClick={() => setI(i - 1)}
            disabled={i === 0}
            className="min-h-11 flex-1 rounded border border-line bg-surface py-3 font-semibold text-ink disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
          >
            ← Sebelumnya
          </button>
          <button
            onClick={() => setI(i + 1)}
            disabled={i === soal.length - 1}
            className="min-h-11 flex-1 rounded border border-line bg-surface py-3 font-semibold text-ink disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
          >
            Berikutnya →
          </button>
        </div>
        <button
          onClick={kumpulkan}
          disabled={!latihanId || mengumpul}
          className="mt-3 min-h-11 w-full rounded py-3 font-semibold text-accent-ink hover:opacity-90 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
          style={{ background: mapel.color }}
        >
          {mengumpul ? "Mengumpulkan..." : "Kumpulkan"}
        </button>
      </div>
    </div>
  );
}

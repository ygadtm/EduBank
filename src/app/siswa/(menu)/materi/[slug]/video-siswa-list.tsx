"use client";

import { useState } from "react";
import { card, inp } from "@/components/ui";

export type VideoSiswa = {
  id: string;
  judul: string;
  ringkasan: string | null;
  videoUrl: string;
};

export default function VideoSiswaList({
  videos,
  warna,
}: {
  videos: VideoSiswa[];
  warna: string;
}) {
  const [cari, setCari] = useState("");
  const kata = cari.trim().toLowerCase();
  const tersaring = kata
    ? videos.filter((v) => v.judul.toLowerCase().includes(kata))
    : videos;

  return (
    <>
      <label className="mt-5 block max-w-sm text-sm">
        <span className="mb-1 block font-semibold text-ink">Cari judul video</span>
        <input
          type="search"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          className={`${inp} w-full`}
          placeholder="Ketik judul materi..."
        />
      </label>

      {videos.length === 0 ? (
        <div className={`${card} mt-5 px-5 py-10 text-center text-sm text-slate-500`}>
          Belum ada materi video untuk mapel ini.
        </div>
      ) : tersaring.length === 0 ? (
        <div className={`${card} mt-5 px-5 py-10 text-center text-sm text-slate-500`}>
          Tidak ada video dengan judul &quot;{cari}&quot;.
        </div>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {tersaring.map((v) => (
            <article key={v.id} className={`${card} flex flex-col p-5`}>
              <h3 className="font-bold">{v.judul}</h3>
              {v.ringkasan && (
                <p className="mt-1 flex-1 text-sm text-slate-500">{v.ringkasan}</p>
              )}
              <a
                href={v.videoUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-block rounded px-4 py-3 text-center text-sm font-semibold text-accent-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
                style={{ background: warna }}
              >
                Tonton Video
              </a>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

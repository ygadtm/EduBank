import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSiswa } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { mapelMeta } from "@/lib/mapel";
import { PageHead } from "@/components/ui";
import VideoSiswaList from "./video-siswa-list";

export default async function VideoPerMapel({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const user = await requireSiswa();
  const { slug } = await params;

  const mapel = await prisma.mapel.findUnique({
    where: { slug },
    select: {
      slug: true,
      nama: true,
      deskripsi: true,
      video: {
        where: { kelas: user.kelas ?? 6 },
        orderBy: [{ urutan: "asc" }, { createdAt: "asc" }],
        select: { id: true, judul: true, ringkasan: true, videoUrl: true },
      },
    },
  });

  if (!mapel) notFound();

  const meta = mapelMeta(mapel.slug);

  return (
    <>
      <PageHead
        icon={meta.icon}
        title={mapel.nama}
        sub={mapel.deskripsi ?? "Materi dan video pembelajaran untuk mapel ini."}
      >
        <Link
          href="/siswa/materi"
          className="rounded-xl bg-slate-100 hover:bg-slate-200 px-4 py-2 text-sm font-bold text-slate-600"
        >
          ← Semua Mapel
        </Link>
      </PageHead>

      <VideoSiswaList videos={mapel.video} warna={meta.color} />
    </>
  );
}

// Hitung durasi latihan dalam detik, dibatasi durasi paket.
// Batas ini melindungi data lama yang `selesai`-nya tercatat jauh setelah
// waktu habis (mis. siswa baru membuka lagi paket berhari-hari kemudian).
export function detikLatihan(
  mulai: Date,
  selesai: Date,
  durasiMenit?: number | null,
): number {
  const detik = Math.max(
    0,
    Math.round((selesai.getTime() - mulai.getTime()) / 1000),
  );
  if (!durasiMenit || durasiMenit <= 0) return detik;
  return Math.min(detik, durasiMenit * 60);
}

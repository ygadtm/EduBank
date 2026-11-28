type JawabanUrut = {
  soalId: string;
  soal: { id: string; createdAt: Date };
};

type SnapshotUrut = {
  soalId: string;
  urutan: number;
};

// Urutkan jawaban sesuai urutan soal saat latihan dikerjakan.
// Snapshot LatihanSoal dipakai lebih dulu; createdAt hanya cadangan untuk data lama.
export function urutkanJawaban<T extends JawabanUrut>(
  jawaban: T[],
  snapshot: SnapshotUrut[],
): T[] {
  const urutan = new Map(snapshot.map((item) => [item.soalId, item.urutan]));

  return [...jawaban].sort((a, b) => {
    const ua = urutan.get(a.soalId);
    const ub = urutan.get(b.soalId);

    if (ua !== undefined && ub !== undefined && ua !== ub) return ua - ub;
    if (ua !== undefined && ub === undefined) return -1;
    if (ua === undefined && ub !== undefined) return 1;

    return (
      a.soal.createdAt.getTime() - b.soal.createdAt.getTime() ||
      a.soal.id.localeCompare(b.soal.id)
    );
  });
}

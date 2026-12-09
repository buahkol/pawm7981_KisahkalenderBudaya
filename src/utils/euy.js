// Euy Points: tingkat kepercayaan penulis kisah. Aturannya disamakan dengan backend
// (app/domain.py, EuyPointsPolicy): 10 poin per kisah terbit + (suara naik - suara turun).
// Backend yang menghitung poin; tabel ini dipakai mode mock dan tampilan (warna, progres).
export const POIN_PER_KISAH = 10;

export const TINGKAT_EUY = [
  { level: 1, min: 0, nama: 'Pendatang', warna: '#64748B' },
  { level: 2, min: 10, nama: 'Warga', warna: '#16A34A' },
  { level: 3, min: 50, nama: 'Penutur', warna: '#005AB5' },
  { level: 4, min: 150, nama: 'Penjaga Kisah', warna: '#7C3AED' },
  { level: 5, min: 400, nama: 'Sesepuh', warna: '#BE5600' },
];

// Bentuk sama dengan field `trust` dari backend: { level, name, next_at }
export function tingkatKepercayaan(poin) {
  let i = 0;
  TINGKAT_EUY.forEach((t, j) => { if (poin >= t.min) i = j; });
  return { level: i + 1, name: TINGKAT_EUY[i].nama, next_at: TINGKAT_EUY[i + 1]?.min ?? null };
}

export function warnaTingkat(level) {
  return (TINGKAT_EUY[(level || 1) - 1] || TINGKAT_EUY[0]).warna;
}

// Progres 0..1 menuju tingkat berikutnya (1 kalau sudah puncak)
export function progresTingkat(poin, trust) {
  if (!trust || trust.next_at == null) return 1;
  const awal = TINGKAT_EUY[trust.level - 1]?.min ?? 0;
  return Math.max(0, Math.min(1, (poin - awal) / (trust.next_at - awal)));
}

// Kenapa user tidak boleh memberi suara pada kisah ini (null = boleh).
// Akun harus berumur 14 hari (aturan backend); can_vote dari /api/me, undefined = data lama, anggap boleh.
export const UMUR_AKUN_MIN_HARI = 14;
export function alasanTidakBisaSuara(kisah, user, formatTanggal) {
  if (kisah.author_id && kisah.author_id === user?.id) return 'Kisahmu sendiri, tidak bisa diberi suara';
  if (user?.can_vote === false) {
    const mulai = user.vote_allowed_from ? ` mulai ${formatTanggal(user.vote_allowed_from)}` : '';
    return `Akun baru bisa memberi suara setelah berumur ${UMUR_AKUN_MIN_HARI} hari${mulai}`;
  }
  return null;
}

// Suara baru setelah tombol ditekan: tekan tombol yang sama = cabut suara
export function suaraBaru(lama, ditekan) {
  return lama === ditekan ? 0 : ditekan;
}

// Hitungan setelah suara berganti, untuk pembaruan optimistis sebelum backend menjawab
export function terapkanSuara(kisah, nilai) {
  const lama = kisah.my_vote || 0;
  let up = kisah.upvotes || 0;
  let down = kisah.downvotes || 0;
  if (lama === 1) up -= 1;
  if (lama === -1) down -= 1;
  if (nilai === 1) up += 1;
  if (nilai === -1) down += 1;
  return { ...kisah, my_vote: nilai, upvotes: up, downvotes: down, score: up - down };
}

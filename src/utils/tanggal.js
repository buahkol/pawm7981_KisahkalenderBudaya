// Fungsi bantu tanggal. Sengaja tanpa library supaya mudah dipelajari.
export const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli',
  'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const BULAN_PENDEK = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];
export const HARI_PENDEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

// Date -> 'YYYY-MM-DD' (pakai waktu lokal, bukan UTC)
export function keISO(d) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const h = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${h}`;
}

// 'YYYY-MM-DD' -> Date lokal
export function dariISO(s) {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function tambahHari(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

// Senin pada minggu yang sama
export function awalMinggu(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const selisih = (x.getDay() + 6) % 7; // Senin = 0
  return tambahHari(x, -selisih);
}

export function formatPanjang(s) {
  const d = dariISO(s);
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatRentang(mulai, selesai) {
  if (!selesai || mulai === selesai) return formatPanjang(mulai);
  return `${formatPanjang(mulai)} s.d. ${formatPanjang(selesai)}`;
}

// Waktu ISO lengkap (mis. batas transfer dari server, UTC) -> '8 Desember 2026 pukul 15.30' waktu HP
export function formatWaktu(iso) {
  const d = new Date(iso);
  const jam = `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()} pukul ${jam}`;
}

// 'YYYY-MM-DD' atau waktu ISO -> '20 Nov 2026' (untuk baris feed yang sempit)
export function formatPendek(s) {
  const d = dariISO(s);
  const b = BULAN_PENDEK[d.getMonth()];
  return `${d.getDate()} ${b.charAt(0)}${b.slice(1).toLowerCase()} ${d.getFullYear()}`;
}

// Tanggal kemunculan acara yang paling relevan untuk ditampilkan (sama dengan occurrences() di backend).
// GET /api/events/{id} memberi tanggal dasar; acara tahunan diproyeksikan ke kemunculan yang belum selesai:
// tahun ini kalau belum lewat, kalau sudah lewat tahun depan. Acara sekali tetap memakai tanggalnya.
export function kemunculanBerikutnya(acara, hariIni = keISO(new Date())) {
  const mulai = acara.start_date;
  const selesai = acara.end_date || mulai;
  if (acara.recurrence !== 'annual' || selesai >= hariIni) return { start_date: mulai, end_date: selesai };
  const panjang = Math.round((dariISO(selesai) - dariISO(mulai)) / 86400000);
  const geser = (tahun) => {
    const d = dariISO(mulai);
    const s = new Date(tahun, d.getMonth(), d.getDate());
    if (s.getMonth() !== d.getMonth()) s.setDate(0); // 29 Feb di tahun biasa -> 28 Feb
    return { start_date: keISO(s), end_date: keISO(tambahHari(s, panjang)) };
  };
  const tahunIni = Number(hariIni.slice(0, 4));
  const ini = geser(tahunIni);
  return ini.end_date >= hariIni ? ini : geser(tahunIni + 1);
}

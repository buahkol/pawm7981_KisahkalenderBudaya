// Bantuan untuk Antrean Acara (kurator) dan Acara Saya (penyelenggara).
//
// Backend mengurutkan antrean dari yang paling mendesak (GET /api/event-queue):
//   1. acara dengan Sorotan berbayar yang sedang berjalan
//   2. acara yang berlangsung dalam 14 hari, terdekat dulu
//   3. sisanya, yang paling lama menunggu dulu
// Tiap item membawa review_kind ('new' | 'edit') dan urgency { featured, days_until, waiting_since }.
// Perubahan acara terbit ada di pending_changes ({ kolom: nilai baru }); selama ditinjau acaranya
// tetap tampil dengan data lama.
import { formatRentang, formatPanjang } from './tanggal';

export const HARI_MENDESAK = 14;

// Label kecil di kartu antrean, supaya kurator tahu kenapa acara ini ada di atas.
// Mengembalikan [{ teks, jenis }] dengan jenis 'sorotan' | 'mendesak' | 'biasa'.
export function labelUrgensi(item) {
  const u = item?.urgency;
  const label = [{ teks: item?.review_kind === 'edit' ? 'Perubahan acara' : 'Acara baru', jenis: 'biasa' }];
  if (!u) return label;
  if (u.featured) label.push({ teks: 'Sorotan berjalan', jenis: 'sorotan' });
  const h = u.days_until;
  if (h === 0) label.push({ teks: 'Sedang berlangsung', jenis: 'mendesak' });
  else if (h === 1) label.push({ teks: 'Besok', jenis: 'mendesak' });
  else if (h != null && h <= HARI_MENDESAK) label.push({ teks: `${h} hari lagi`, jenis: 'mendesak' });
  return label;
}

const NAMA_KOLOM = {
  name: 'Nama', description: 'Deskripsi', region_code: 'Kecamatan', start_date: 'Tanggal',
  location_text: 'Lokasi', lat: 'Titik peta', setting: 'Tempat', expected_attendance: 'Perkiraan pengunjung',
  recurrence: 'Pengulangan', source_url: 'Sumber', image_url: 'Foto',
};

const TEMPAT = { outdoor: 'Outdoor', indoor: 'Indoor' };
const ULANG = { once: 'Sekali', annual: 'Tahunan' };

function teksNilai(kolom, nilai, namaWilayah) {
  if (nilai == null || nilai === '') return '(kosong)';
  if (kolom === 'region_code') return namaWilayah ? namaWilayah(nilai) : nilai;
  if (kolom === 'setting') return TEMPAT[nilai] || nilai;
  if (kolom === 'recurrence') return ULANG[nilai] || nilai;
  return String(nilai);
}

// Daftar perubahan untuk ditampilkan: [{ kolom, label, lama, baru }].
// Tanggal mulai/selesai digabung jadi satu baris, begitu juga lat/lon.
export function daftarPerubahan(acara, namaWilayah) {
  const p = acara?.pending_changes;
  if (!p) return [];
  const hasil = [];
  const sudah = new Set();
  for (const kolom of Object.keys(p)) {
    if (sudah.has(kolom)) continue;
    if (kolom === 'start_date' || kolom === 'end_date') {
      sudah.add('start_date'); sudah.add('end_date');
      const baruMulai = p.start_date ?? acara.start_date;
      const baruSelesai = p.end_date ?? acara.end_date;
      hasil.push({
        kolom: 'tanggal', label: NAMA_KOLOM.start_date,
        lama: formatRentang(acara.start_date, acara.end_date), baru: formatRentang(baruMulai, baruSelesai),
      });
    } else if (kolom === 'lat' || kolom === 'lon') {
      sudah.add('lat'); sudah.add('lon');
      const lama = acara.location || {};
      const lat = p.lat ?? lama.lat;
      const lon = p.lon ?? lama.lon;
      hasil.push({ kolom: 'titik', label: NAMA_KOLOM.lat, lama: `${lama.lat}, ${lama.lon}`, baru: `${lat}, ${lon}` });
    } else {
      sudah.add(kolom);
      hasil.push({
        kolom, label: NAMA_KOLOM[kolom] || kolom,
        lama: teksNilai(kolom, acara[kolom], namaWilayah), baru: teksNilai(kolom, p[kolom], namaWilayah),
      });
    }
  }
  return hasil;
}

// Data acara seperti yang akan tampil kalau perubahannya disetujui (untuk mengisi form ubah lagi)
export function acaraDenganPerubahan(acara) {
  const p = acara?.pending_changes;
  if (!p) return acara;
  const { lat, lon, ...lain } = p;
  const lokasi = acara.location || {};
  return {
    ...acara, ...lain,
    location: { lat: lat ?? lokasi.lat, lon: lon ?? lokasi.lon },
  };
}

// Teks status perubahan untuk penyelenggara
export function teksPerubahanMenunggu(acara) {
  if (!acara?.pending_changes) return null;
  const sejak = acara.pending_since ? ` sejak ${formatPanjang(acara.pending_since.slice(0, 10))}` : '';
  return `Perubahanmu menunggu tinjauan kurator${sejak}. Sampai disetujui, acara tetap tampil dengan data lama.`;
}

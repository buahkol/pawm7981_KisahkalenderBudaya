// Fungsi bantu lokasi dan jam buka tempat.
import { dariISO } from './tanggal';

// Jarak dua titik di permukaan bumi (rumus haversine), dalam km
export function jarakKm(lat1, lon1, lat2, lon2) {
  const rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

// Tempat dalam radius tertentu dari sebuah titik, urut dari yang terdekat.
// Setiap tempat diberi tambahan jarak_km.
export function tempatTerdekat(daftar, lat, lon, radiusKm) {
  if (lat == null || lon == null) return [];
  return daftar
    .map((t) => ({ ...t, jarak_km: jarakKm(lat, lon, t.lat, t.lon) }))
    .filter((t) => t.jarak_km <= radiusKm)
    .sort((a, b) => a.jarak_km - b.jarak_km);
}

// Huruf kecil, tanda baca jadi spasi: "Monumen Bandung Lautan Api (Tegallega)" -> "monumen bandung lautan api"
function rapikan(teks) {
  return (teks || '')
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ') // keterangan dalam kurung tidak ikut dicocokkan
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// Apakah nama tempat disebut utuh di dalam teks (judul + isi kisah)?
export function namaDisebut(namaTempat, teks) {
  const nama = rapikan(namaTempat);
  return nama.length > 0 && ` ${rapikan(teks)} `.includes(` ${nama} `);
}

// Tempat dari Katalog Tempat Jelajah Rute yang berkaitan dengan sebuah kisah.
//   lokasi: tempat yang namanya disebut di judul/isi kisah, dicari di SELURUH katalog
//           (kisah kiriman warga sering tidak punya titik, jadi tidak bisa dibatasi jarak).
//   lain:   tempat di sekitar titik kisah. Kalau kisah tidak punya titik, pakai titik
//           lokasi kisah yang ketemu dari nama. Kalau itu pun tidak ada, pakai kecamatan yang sama.
// Daftar kisah (Beranda) hanya punya ringkasan, jadi yang dicocokkan adalah summary.
export function tempatUntukKisah(katalog, kisah, { radiusKm = 5, maksLokasi = 2, maksLain = 3 } = {}) {
  const teks = `${kisah.title || ''} ${kisah.body || kisah.summary || ''}`;
  const titikKisah = kisah.location && kisah.location.lat != null ? kisah.location : null;

  let lokasi = katalog.filter((t) => namaDisebut(t.nama, teks));
  if (titikKisah) {
    lokasi = lokasi
      .map((t) => ({ ...t, jarak_km: jarakKm(titikKisah.lat, titikKisah.lon, t.lat, t.lon) }))
      .sort((a, b) => a.jarak_km - b.jarak_km);
  }
  lokasi = lokasi.slice(0, maksLokasi);
  const idLokasi = new Set(lokasi.map((t) => t.id));

  const titik = titikKisah || (lokasi[0] ? { lat: lokasi[0].lat, lon: lokasi[0].lon } : null);
  if (titik) {
    const lain = tempatTerdekat(katalog, titik.lat, titik.lon, radiusKm)
      .filter((t) => !idLokasi.has(t.id))
      .slice(0, maksLain);
    return {
      lokasi,
      lain,
      judulLain: lokasi.length ? 'Wisata lain di sekitar' : 'Wisata di sekitar',
      dariKecamatan: false,
    };
  }

  const lain = katalog.filter((t) => kisah.region_code && t.region_code === kisah.region_code).slice(0, maksLain);
  return { lokasi, lain, judulLain: 'Wisata di kecamatan yang sama', dariKecamatan: true };
}

export function formatJarak(km) {
  if (km == null) return '';
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1).replace('.', ',')} km`;
}

// jamBuka: array 7 hari (indeks 0 = Minggu, sama dengan Date.getDay()),
// tiap hari ['08:00', '17:00'] atau null kalau tutup.
// Mengembalikan { buka, teks } untuk tanggal 'YYYY-MM-DD', atau null kalau jam buka tidak diketahui.
export function statusBuka(jamBuka, tanggal) {
  if (!jamBuka) return null;
  const jam = jamBuka[dariISO(tanggal).getDay()];
  if (!jam) return { buka: false, teks: 'Tutup' };
  const titik = (s) => s.replace(':', '.');
  return { buka: true, teks: `Buka ${titik(jam[0])}–${titik(jam[1])}` };
}

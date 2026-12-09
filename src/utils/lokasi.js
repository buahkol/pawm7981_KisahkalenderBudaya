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

// Batas jarak untuk tempat yang hanya disebut di isi kisah (bukan di judul). 3 km supaya gunung
// (titik kisah Sangkuriang ke Gunung Tangkuban Parahu 2,9 km) masuk, tapi tempat yang disebut
// sekilas dan letaknya jauh tidak (Monumen Perjuangan menyebut Gedung Sate, 1 km lebih).
const RADIUS_DISEBUT_KM = 3;

// Tempat yang PERSIS menjadi tempat kisah (paling banyak satu), atau null:
//   1. nama tempat ada di JUDUL kisah. Judul menyebut subjek kisah ("Gua Pawon, Rumah Manusia
//      Prasejarah"). Kalau ada beberapa ("Masjid Raya Bandung di Alun-Alun"), pilih nama terpanjang
//      karena paling spesifik.
//   2. kalau tidak ada: nama disebut di ISI kisah dan letaknya <= 3 km dari titik kisah.
// Tidak pernah menebak dari jarak saja: kisah kuliner dan seni memakai titik cadangan di pusat kota,
// jadi tempat terdekatnya (Jalan Braga) bukan tempat kisahnya.
function tempatKisah(katalog, kisah, titikKisah) {
  const diJudul = katalog.filter((t) => namaDisebut(t.nama, kisah.title));
  if (diJudul.length) {
    return diJudul.reduce((a, b) => (rapikan(b.nama).length > rapikan(a.nama).length ? b : a));
  }
  if (!titikKisah) return null;
  const isi = kisah.body || kisah.summary || '';
  return katalog
    .filter((t) => namaDisebut(t.nama, isi))
    .map((t) => ({ t, km: jarakKm(titikKisah.lat, titikKisah.lon, t.lat, t.lon) }))
    .filter((x) => x.km <= RADIUS_DISEBUT_KM)
    .sort((a, b) => a.km - b.km)[0]?.t || null;
}

// Tempat dari Katalog Tempat Jelajah Rute yang berkaitan dengan sebuah kisah.
//   lokasi: [tempat kisah] atau [] (lihat tempatKisah), diberi jarak_km dari titik kisah kalau ada.
//   lain:   tempat di sekitar titik kisah. Kalau kisah tidak punya titik, pakai titik
//           tempat kisah. Kalau itu pun tidak ada, pakai kecamatan yang sama.
// Daftar kisah (Beranda) hanya punya ringkasan, jadi yang dicocokkan adalah summary.
export function tempatUntukKisah(katalog, kisah, { radiusKm = 5, maksLain = 3 } = {}) {
  // Kisah kuliner tidak terikat satu lokasi wisata spesifik, jadi tidak menampilkan wisata di sekitar.
  if (kisah?.type === 'kuliner') {
    return { lokasi: [], lain: [], judulLain: '', dariKecamatan: false };
  }
  const titikKisah = kisah.location && kisah.location.lat != null ? kisah.location : null;

  const tepat = tempatKisah(katalog, kisah, titikKisah);
  const lokasi = !tepat ? []
    : [titikKisah ? { ...tepat, jarak_km: jarakKm(titikKisah.lat, titikKisah.lon, tepat.lat, tepat.lon) } : tepat];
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

// "-6.9211, 107.6094" (format salinan Google Maps) -> { lat, lon }, atau null kalau bukan koordinat
export function bacaKoordinat(teks) {
  const angka = (teks || '').split(/[,\s]+/).filter(Boolean).map(Number);
  if (angka.length !== 2 || angka.some(Number.isNaN)) return null;
  const [lat, lon] = angka;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
  return { lat, lon };
}

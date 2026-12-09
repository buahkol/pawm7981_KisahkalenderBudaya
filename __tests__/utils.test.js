import { diffKata, jumlahPerubahan } from '../src/utils/diffKata';
import { formatRupiah } from '../src/utils/uang';
import { tautanAman } from '../src/utils/tautan';
import {
  jarakKm, tempatTerdekat, namaDisebut, tempatUntukKisah, formatJarak, statusBuka,
} from '../src/utils/lokasi';

describe('utils/diffKata (perapian ejaan AI untuk kurator)', () => {
  test('menandai kata yang dihapus dan ditambah', () => {
    const seg = diffKata('kegiatan ini di sebut ngabuburit', 'Kegiatan ini disebut ngabuburit');
    expect(seg.map((s) => s.jenis)).toEqual(['hapus', 'tambah', 'sama', 'hapus', 'tambah', 'sama']);
    expect(jumlahPerubahan(seg)).toBe(2);
  });

  test('teks sama persis berarti tidak ada perubahan', () => {
    const seg = diffKata('Asal usul Situ Patenggang', 'Asal usul Situ Patenggang');
    expect(seg).toEqual([{ jenis: 'sama', teks: 'Asal usul Situ Patenggang' }]);
    expect(jumlahPerubahan(seg)).toBe(0);
  });

  test('teks terlalu panjang dilewati (null)', () => {
    const panjang = 'kata '.repeat(1100);
    expect(diffKata(panjang, panjang)).toBeNull();
  });
});

describe('utils/uang dan utils/tautan', () => {
  test('formatRupiah memakai pemisah ribuan titik', () => {
    expect(formatRupiah(99123)).toBe('Rp99.123');
    expect(formatRupiah(null)).toBe('Rp0');
  });

  test('tautanAman hanya menerima http dan https', () => {
    expect(tautanAman('https://id.wikipedia.org/wiki/Sangkuriang')).toBe(true);
    expect(tautanAman('http://contoh.id')).toBe(true);
    expect(tautanAman('javascript:alert(1)')).toBe(false);
    expect(tautanAman('intent://buka#Intent;end')).toBe(false);
    expect(tautanAman('Buku Sejarah Bandung')).toBe(false);
    expect(tautanAman(undefined)).toBe(false);
  });
});

describe('utils/lokasi (data Katalog Tempat Jelajah Rute)', () => {
  const tahura = { id: 'p1', nama: 'Taman Hutan Raya Ir. H. Djuanda', lat: -6.8566, lon: 107.6326, region_code: '32.73.04' };
  const selasar = { id: 'p2', nama: 'Selasar Sunaryo Art Space', lat: -6.8556, lon: 107.6389, region_code: '32.73.04' };
  const gedungSate = { id: 'p3', nama: 'Gedung Sate', lat: -6.9025, lon: 107.6188, region_code: '32.73.20' };
  const katalog = [tahura, selasar, gedungSate];

  test('jarakKm memakai rumus haversine', () => {
    expect(jarakKm(-6.9, 107.6, -6.9, 107.6)).toBe(0);
    // 1 derajat lintang kira-kira 111 km
    expect(jarakKm(0, 0, 1, 0)).toBeCloseTo(111.2, 0);
  });

  test('tempatTerdekat menyaring radius dan mengurutkan dari yang terdekat', () => {
    const hasil = tempatTerdekat(katalog, tahura.lat, tahura.lon, 1);
    expect(hasil.map((t) => t.id)).toEqual(['p1', 'p2']);
    expect(tempatTerdekat(katalog, null, null, 5)).toEqual([]);
  });

  test('namaDisebut mengabaikan huruf besar, tanda baca, dan keterangan dalam kurung', () => {
    expect(namaDisebut('Gedung Sate', 'Kisah di balik GEDUNG SATE, Bandung')).toBe(true);
    expect(namaDisebut('Monumen Bandung Lautan Api (Tegallega)', 'monumen bandung lautan api')).toBe(true);
    expect(namaDisebut('Gedung Sate', 'Gedung Satelit')).toBe(false);
  });

  test('tempatUntukKisah: tempat yang disebut di judul menjadi lokasi kisah, sisanya wisata di sekitar', () => {
    const kisah = { title: 'Gua Jepang di Taman Hutan Raya Ir. H. Djuanda', body: 'Gua peninggalan perang.', region_code: '32.73.04' };
    const t = tempatUntukKisah(katalog, kisah);
    expect(t.lokasi.map((x) => x.id)).toEqual(['p1']);
    expect(t.lain.map((x) => x.id)).toEqual(['p2']);
    expect(t.judulLain).toBe('Wisata lain di sekitar');
    expect(t.dariKecamatan).toBe(false);
  });

  test('tempatUntukKisah: tanpa titik dan tanpa nama tempat, pakai kecamatan yang sama', () => {
    const t = tempatUntukKisah(katalog, { title: 'Legenda', summary: 'Kisah warga', region_code: '32.73.20' });
    expect(t.lokasi).toEqual([]);
    expect(t.lain.map((x) => x.id)).toEqual(['p3']);
    expect(t.dariKecamatan).toBe(true);
  });

  test('tempatUntukKisah: kisah kuliner tidak menampilkan wisata di sekitar', () => {
    const t = tempatUntukKisah(katalog, {
      type: 'kuliner',
      title: 'Batagor di Gedung Sate',
      region_code: '32.73.20',
      location: { lat: gedungSate.lat, lon: gedungSate.lon },
    });
    expect(t.lokasi).toEqual([]);
    expect(t.lain).toEqual([]);
    expect(t.dariKecamatan).toBe(false);
  });

  test('formatJarak dan statusBuka', () => {
    expect(formatJarak(0.45)).toBe('450 m');
    expect(formatJarak(2.94)).toBe('2,9 km');
    const jam = [null, ['08:00', '16:00'], null, null, null, null, null];
    expect(statusBuka(jam, '2026-12-07')).toEqual({ buka: true, teks: 'Buka 08.00–16.00' }); // Senin
    expect(statusBuka(jam, '2026-12-13')).toEqual({ buka: false, teks: 'Tutup' }); // Minggu
    expect(statusBuka(null, '2026-12-07')).toBeNull();
  });
});

import { labelUrgensi, daftarPerubahan, acaraDenganPerubahan, teksPerubahanMenunggu } from '../src/utils/antreanAcara';
import { formatRentang } from '../src/utils/tanggal';

const acara = {
  id: 'evt_1', name: 'Pentas Lama', start_date: '2027-01-10', end_date: '2027-01-10', setting: 'outdoor',
  region_code: '32.73.01', location: { lat: -6.9, lon: 107.6 }, location_text: 'Balai Desa', description: null,
};

describe('labelUrgensi', () => {
  test('acara baru tanpa urgensi', () => {
    expect(labelUrgensi({ review_kind: 'new', urgency: { featured: false, days_until: 40 } }))
      .toEqual([{ teks: 'Acara baru', jenis: 'biasa' }]);
  });
  test('perubahan acara bersorotan yang berlangsung sebentar lagi', () => {
    const l = labelUrgensi({ review_kind: 'edit', urgency: { featured: true, days_until: 3 } });
    expect(l.map((x) => x.teks)).toEqual(['Perubahan acara', 'Sorotan berjalan', '3 hari lagi']);
  });
  test('hari ini, besok, dan batas 14 hari', () => {
    const teks = (h) => labelUrgensi({ review_kind: 'new', urgency: { featured: false, days_until: h } }).map((x) => x.teks);
    expect(teks(0)).toContain('Sedang berlangsung');
    expect(teks(1)).toContain('Besok');
    expect(teks(14)).toContain('14 hari lagi');
    expect(teks(15)).toEqual(['Acara baru']);
    expect(teks(null)).toEqual(['Acara baru']);
  });
});

describe('daftarPerubahan', () => {
  test('tanpa perubahan', () => {
    expect(daftarPerubahan(acara)).toEqual([]);
  });
  test('tanggal digabung, nilai diterjemahkan', () => {
    const d = daftarPerubahan({
      ...acara,
      pending_changes: { start_date: '2027-01-11', end_date: '2027-01-12', setting: 'indoor', description: 'Baru',
        region_code: '32.73.02' },
    }, (c) => `Kec ${c}`);
    expect(d).toEqual([
      { kolom: 'tanggal', label: 'Tanggal', lama: formatRentang('2027-01-10', '2027-01-10'),
        baru: formatRentang('2027-01-11', '2027-01-12') },
      { kolom: 'setting', label: 'Tempat', lama: 'Outdoor', baru: 'Indoor' },
      { kolom: 'description', label: 'Deskripsi', lama: '(kosong)', baru: 'Baru' },
      { kolom: 'region_code', label: 'Kecamatan', lama: 'Kec 32.73.01', baru: 'Kec 32.73.02' },
    ]);
  });
  test('titik peta jadi satu baris', () => {
    const d = daftarPerubahan({ ...acara, pending_changes: { lat: -6.8 } });
    expect(d).toEqual([{ kolom: 'titik', label: 'Titik peta', lama: '-6.9, 107.6', baru: '-6.8, 107.6' }]);
  });
});

test('acaraDenganPerubahan mengisi form dengan perubahan yang menunggu', () => {
  expect(acaraDenganPerubahan(acara)).toBe(acara);
  const a = acaraDenganPerubahan({ ...acara, pending_changes: { name: 'Pentas Baru', lon: 107.7 } });
  expect(a.name).toBe('Pentas Baru');
  expect(a.location).toEqual({ lat: -6.9, lon: 107.7 });
  expect(a.start_date).toBe('2027-01-10');
});

test('teksPerubahanMenunggu', () => {
  expect(teksPerubahanMenunggu(acara)).toBeNull();
  expect(teksPerubahanMenunggu({ ...acara, pending_changes: { name: 'x' } })).toMatch(/tetap tampil dengan data lama/);
});

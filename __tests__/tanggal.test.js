import {
  keISO, dariISO, tambahHari, awalMinggu, formatPanjang, formatRentang,
} from '../src/utils/tanggal';

describe('utils/tanggal', () => {
  test('keISO dan dariISO saling balik, memakai waktu lokal', () => {
    expect(keISO(new Date(2026, 11, 9))).toBe('2026-12-09');
    expect(keISO(dariISO('2027-02-06'))).toBe('2027-02-06');
    // bagian jam dari timestamp ISO diabaikan
    expect(keISO(dariISO('2026-12-09T23:59:00Z'))).toBe('2026-12-09');
  });

  test('tambahHari melintasi pergantian bulan dan tahun', () => {
    expect(keISO(tambahHari(new Date(2026, 11, 30), 3))).toBe('2027-01-02');
    expect(keISO(tambahHari(new Date(2027, 2, 1), -1))).toBe('2027-02-28');
  });

  test('awalMinggu selalu jatuh di hari Senin', () => {
    // 9 Des 2026 = Rabu, 13 Des 2026 = Minggu, 7 Des 2026 = Senin
    expect(keISO(awalMinggu(new Date(2026, 11, 9)))).toBe('2026-12-07');
    expect(keISO(awalMinggu(new Date(2026, 11, 13)))).toBe('2026-12-07');
    expect(keISO(awalMinggu(new Date(2026, 11, 7)))).toBe('2026-12-07');
  });

  test('format tanggal berbahasa Indonesia', () => {
    expect(formatPanjang('2027-02-06')).toBe('6 Februari 2027');
    expect(formatRentang('2027-02-06', '2027-02-06')).toBe('6 Februari 2027');
    expect(formatRentang('2026-12-07', '2026-12-13')).toBe('7 Desember 2026 s.d. 13 Desember 2026');
  });
});

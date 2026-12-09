// Perbaikan putaran kedua dari docs/SKENARIO-UJI.md (bagian 11).
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { kemunculanBerikutnya } from '../src/utils/tanggal';
import { teksSorotanDijeda, sisaHariSorotan } from '../src/utils/sorotan';
import TinjauKirimanScreen from '../src/screens/TinjauKirimanScreen';
import AntreanSorotanScreen from '../src/screens/AntreanSorotanScreen';
import KirimanSayaScreen from '../src/screens/KirimanSayaScreen';
import AcaraSayaScreen from '../src/screens/AcaraSayaScreen';
import ApiService from '../src/services/ApiService';
import { konfirmasi } from '../src/utils/konfirmasi';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: jest.fn() }),
  useFocusEffect: (cb) => { require('react').useEffect(() => cb(), [cb]); },
}));
jest.mock('../src/context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'usr_kurator', role: 'curator' } }) }));
jest.mock('../src/utils/konfirmasi', () => ({ konfirmasi: jest.fn(), beriTahu: jest.fn() }));
jest.mock('../src/services/ApiService', () => ({
  __esModule: true,
  default: {
    getSubmission: jest.fn(), decideSubmission: jest.fn(), getAntreanSorotan: jest.fn(), putuskanSorotan: jest.fn(),
    getMySubmissions: jest.fn(), getMyEvents: jest.fn(), getPesananSorotanSaya: jest.fn(),
    regionName: (c) => c, wilayah: (c) => ({ code: c, name: `Kec ${c}`, kabkota: 'Kota Bandung' }),
  },
}));

beforeEach(() => jest.clearAllMocks());

describe('S10: kemunculan berikutnya acara tahunan', () => {
  const tahunan = { start_date: '2026-03-23', end_date: '2026-03-24', recurrence: 'annual' };
  test('tanggal tahun dasar yang sudah lewat digeser ke tahun depan', () => {
    expect(kemunculanBerikutnya(tahunan, '2026-12-09')).toEqual({ start_date: '2027-03-23', end_date: '2027-03-24' });
  });
  test('kemunculan tahun ini yang belum lewat dipakai', () => {
    expect(kemunculanBerikutnya({ ...tahunan, start_date: '2025-12-20', end_date: '2025-12-21' }, '2026-12-09'))
      .toEqual({ start_date: '2026-12-20', end_date: '2026-12-21' });
  });
  test('acara sekali dan acara yang belum lewat tidak digeser', () => {
    expect(kemunculanBerikutnya({ ...tahunan, recurrence: 'once' }, '2026-12-09'))
      .toEqual({ start_date: '2026-03-23', end_date: '2026-03-24' });
  });
  test('29 Februari di tahun biasa menjadi 28 Februari', () => {
    expect(kemunculanBerikutnya({ start_date: '2024-02-29', end_date: '2024-02-29', recurrence: 'annual' }, '2026-12-09'))
      .toEqual({ start_date: '2027-02-28', end_date: '2027-02-28' });
  });
});

describe('S8: teks Sorotan yang dijeda', () => {
  const acara = { featured_until: '2026-12-22', featured_paused_since: '2026-12-09' };
  test('sisa hari dihitung dari hari dijeda sampai akhir masa', () => {
    expect(sisaHariSorotan(acara)).toBe(14);
  });
  test('ditolak: Sorotan berhenti dan dilanjutkan setelah diajukan ulang', () => {
    const t = teksSorotanDijeda({ ...acara, status: 'rejected' });
    expect(t).toMatch(/berhenti karena perubahan acara ditolak/);
    expect(t).toMatch(/Sisa 14 hari dilanjutkan setelah acaranya diubah, diajukan ulang/);
  });
  test('ditinjau: dijeda selama ditinjau', () => {
    expect(teksSorotanDijeda({ ...acara, status: 'in_review' })).toMatch(/dijeda selama perubahan ditinjau; sisa 14 hari/);
  });
});

describe('S12: Duplikat, tolak di Tinjau Kiriman', () => {
  const kiriman = {
    id: 'sub_1', author_id: 'usr_warga', region_code: '32.73.09', type: 'legenda', title: 'Sangkuriang',
    body: 'Isi kisah', sources: [], oral_knowledge: true, status: 'in_review', ai_status: 'queued',
    ai_assist: { duplicate_candidates: [{ story_id: 'sty_1', title: 'Legenda Sangkuriang', similarity: 0.9 }] },
  };

  test('tombol menjadi tolak dan alasan diminta sebelum dialog', async () => {
    ApiService.getSubmission.mockResolvedValue(kiriman);
    await render(<TinjauKirimanScreen route={{ params: { id: 'sub_1' } }} navigation={{ goBack: jest.fn() }} />);
    // T8: kandidat sudah ada walau AI masih antre
    expect(await screen.findByText('Legenda Sangkuriang')).toBeTruthy();

    await fireEvent.press(screen.getByText('Duplikat, tolak'));
    expect(screen.getByText('Tolak sebagai duplikat')).toBeTruthy();
    await fireEvent.press(screen.getByText('Tolak sebagai duplikat'));
    expect(screen.getByText(/Tulis alasan dulu, misalnya kisah mana/)).toBeTruthy();
    expect(konfirmasi).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByPlaceholderText('Wajib diisi kalau minta revisi atau menolak'), 'Sama dengan kisah terbit');
    await fireEvent.press(screen.getByText('Tolak sebagai duplikat'));
    expect(konfirmasi).toHaveBeenCalledWith('Tolak sebagai duplikat?', 'Sangkuriang', 'Tolak', expect.any(Function));
  });
});

describe('T6, T7, S9: Antrean Sorotan', () => {
  const order = (extra) => ({
    id: 'srt_1', event_id: 'evt_1', event_name: 'Festival Uji', weeks: 2, amount: 198123, unique_code: 123,
    sender_name: 'Sanggar', user_display: 'P', status: 'awaiting_verification', event_status: 'published', ...extra,
  });
  const tampilkan = async (o) => {
    ApiService.getAntreanSorotan.mockResolvedValue({ items: [o] });
    await render(<AntreanSorotanScreen navigation={{ navigate: jest.fn() }} />);
    await screen.findByText('Festival Uji');
  };

  test('acara dihapus: pesan yang benar, tidak bisa diaktifkan, tanpa Lihat acara', async () => {
    await tampilkan(order({ event_status: 'deleted' }));
    expect(screen.getByText('Acara sudah dihapus. Tolak pesanan ini dan kembalikan dananya.')).toBeTruthy();
    expect(screen.queryByText('Lihat acara')).toBeNull();
    await fireEvent.press(screen.getByText('Aktifkan'));
    expect(konfirmasi).not.toHaveBeenCalled();
  });

  test('perubahan acara ditolak: pesan penolakan, bukan "sedang dicek ulang"', async () => {
    await tampilkan(order({ event_status: 'rejected' }));
    expect(screen.getByText(/Perubahan acara ditolak, jadi Sorotan belum bisa diaktifkan/)).toBeTruthy();
    expect(screen.queryByText(/sedang dicek ulang/)).toBeNull();
  });

  test('verifikasi terlambat: kurator diperingatkan masa tayang melewati akhir acara', async () => {
    await tampilkan(order({ event_end: '2026-12-16', featured_until_if_approved: '2026-12-28' }));
    expect(screen.getByText(/tayang sampai 28 Desember 2026; acara selesai 16 Desember 2026/)).toBeTruthy();
    expect(screen.getByText(/Sebagian masa tayang jatuh setelah acara selesai/)).toBeTruthy();
  });
});

describe('R8 dan T6: Kiriman Saya dan Acara Saya', () => {
  test('kiriman terbit membuka kisahnya di tab Beranda', async () => {
    const navigation = { navigate: jest.fn() };
    ApiService.getMySubmissions.mockResolvedValue({ items: [
      { id: 'sub_1', title: 'Kisah Terbit', status: 'published', story_id: 'sty_9', region_code: '32.73.09' },
    ] });
    await render(<KirimanSayaScreen navigation={navigation} />);
    await fireEvent.press(await screen.findByText('Buka kisah'));
    expect(navigation.navigate).toHaveBeenCalledWith('BerandaTab', { screen: 'DetailKisah', params: { id: 'sty_9' } });
  });

  test('pesanan Sorotan untuk acara yang dihapus tetap terlihat beserta catatan kurator', async () => {
    ApiService.getMyEvents.mockResolvedValue({ items: [] });
    ApiService.getPesananSorotanSaya.mockResolvedValue({ items: [
      { id: 'srt_1', event_name: 'Festival Dihapus', event_status: 'deleted', status: 'rejected', weeks: 1,
        amount: 99123, decision_note: 'Dana dikembalikan 10 Des' },
      { id: 'srt_2', event_name: 'Acara Lain', event_status: 'published', status: 'approved', weeks: 1, amount: 99000 },
    ] });
    await render(<AcaraSayaScreen navigation={{ navigate: jest.fn(), getState: () => ({ routes: [{ name: 'Profil' }] }) }} />);
    expect(await screen.findByText('Pesanan Sorotan untuk acara yang dihapus')).toBeTruthy();
    expect(screen.getByText('Festival Dihapus')).toBeTruthy();
    expect(screen.getByText('Catatan kurator: Dana dikembalikan 10 Des')).toBeTruthy();
    expect(screen.queryByText('Acara Lain')).toBeNull();
    await waitFor(() => expect(ApiService.getPesananSorotanSaya).toHaveBeenCalledTimes(1));
  });
});

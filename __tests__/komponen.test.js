// Uji komponen dan layar dengan React Native Testing Library.
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { renderHook } from '@testing-library/react-native';
import useWindowDimensions from 'react-native/Libraries/Utilities/useWindowDimensions';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import KartuAcara from '../src/components/KartuAcara';
import KirimKisahScreen from '../src/screens/KirimKisahScreen';
import useUkuranNavbar from '../src/hooks/useUkuranNavbar';
import ApiService from '../src/services/ApiService';

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(() => ({ width: 390, height: 844, scale: 2, fontScale: 1 })),
}));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('../src/services/ApiService', () => ({
  __esModule: true,
  default: {
    submitStory: jest.fn(), resubmitStory: jest.fn(), searchRegionCodes: jest.fn(), regionName: (c) => c,
    wilayah: (c) => (c ? { code: c, name: `Kec ${c}`, kabkota: 'Kota Bandung' } : null),
  },
}));
const mockUser = { current: { id: 'usr_1', home_region_code: '32.73.01' } };
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ goBack: jest.fn() }) }));
jest.mock('../src/context/AuthContext', () => ({ useAuth: () => ({ user: mockUser.current }) }));

describe('<KartuAcara /> status waktu acara', () => {
  const acara = (start_date, end_date) => ({
    id: 'evt_1', name: 'Pameran Wayang Golek', start_date, end_date,
    location_text: 'Museum Sri Baduga', setting: 'indoor', expected_attendance: 800,
  });

  beforeEach(() => { jest.useFakeTimers({ now: new Date(2026, 11, 9, 10) }); }); // Rabu 9 Des 2026
  afterEach(() => { jest.useRealTimers(); });

  test('acara beberapa hari yang sudah mulai ditandai Berlangsung beserta tanggal akhirnya', async () => {
    await render(<KartuAcara acara={acara('2026-12-07', '2026-12-13')} />);
    expect(screen.getByText('BERLANGSUNG · S.D. 13 DES')).toBeTruthy();
    expect(screen.getByText('s.d.')).toBeTruthy();
  });

  test('acara satu hari di hari ini ditandai Hari ini', async () => {
    await render(<KartuAcara acara={acara('2026-12-09', '2026-12-09')} />);
    expect(screen.getByText('HARI INI')).toBeTruthy();
  });

  test('acara yang sudah lewat ditandai Selesai, acara mendatang tanpa label', async () => {
    await render(<KartuAcara acara={acara('2026-12-01', '2026-12-02')} />);
    expect(screen.getByText('SELESAI')).toBeTruthy();
    await render(<KartuAcara acara={acara('2026-12-20', '2026-12-20')} />);
    expect(screen.queryByText(/BERLANGSUNG|HARI INI|SELESAI/)).toBeNull();
  });

  test('acara Sorotan selalu diberi label berbayar', async () => {
    await render(<KartuAcara acara={{ ...acara('2026-12-20', '2026-12-20'), featured: true }} />);
    expect(screen.getByText('SOROTAN · BERBAYAR')).toBeTruthy();
  });
});

describe('<KirimKisahScreen /> validasi form (US-01)', () => {
  const navigation = { navigate: jest.fn(), goBack: jest.fn() };

  test('form kosong tidak dikirim dan setiap kolom wajib memberi pesan', async () => {
    await render(<KirimKisahScreen navigation={navigation} route={{}} />);
    await fireEvent.press(screen.getByText('Kirim ke Kurator'));
    expect(await screen.findByText('Judul wajib diisi')).toBeTruthy();
    expect(screen.getByText('Pilih salah satu jenis')).toBeTruthy();
    expect(screen.getByText('Kecamatan tempat kisah wajib dipilih dari daftar')).toBeTruthy();
    expect(screen.getByText('Isi kisah 150 sampai 3000 karakter (sekarang 0)')).toBeTruthy();
    expect(screen.getByText('Isi sumber, atau tandai sebagai pengetahuan lisan warga')).toBeTruthy();
    expect(ApiService.submitStory).not.toHaveBeenCalled();
  });

  test('isi kisah yang terlalu pendek ditolak dengan jumlah karakternya', async () => {
    await render(<KirimKisahScreen navigation={navigation} route={{}} />);
    await fireEvent.changeText(screen.getByPlaceholderText(/Ceritakan kisahnya/), 'Terlalu pendek');
    await fireEvent.press(screen.getByText('Kirim ke Kurator'));
    expect(await screen.findByText('Isi kisah 150 sampai 3000 karakter (sekarang 14)')).toBeTruthy();
  });

  test('form valid dikirim ke backend, lalu dikosongkan', async () => {
    ApiService.searchRegionCodes.mockResolvedValue({ items: [{ code: '32.17.01', name: 'Lembang', kabkota: 'Kabupaten Bandung Barat' }] });
    ApiService.submitStory.mockResolvedValue({ id: 'sub_1', status: 'in_review' });
    await render(<KirimKisahScreen navigation={navigation} route={{}} />);

    await fireEvent.changeText(screen.getByPlaceholderText('Contoh: Asal Usul Situ Patenggang'), 'Legenda Curug Omas');
    await fireEvent.press(screen.getByText('Legenda'));
    await fireEvent.changeText(screen.getByPlaceholderText('Ketik nama kecamatan...'), 'Lemb');
    await fireEvent.press(await screen.findByText('Lembang', {}, { timeout: 2000 }));
    await fireEvent.changeText(screen.getByPlaceholderText(/Ceritakan kisahnya/), 'Air terjun ini dikisahkan warga. '.repeat(6));
    await fireEvent.changeText(screen.getByPlaceholderText(/Link Wikipedia/), 'Wawancara Pak Dede, pemandu Lembang');
    await fireEvent.press(screen.getByText('Kirim ke Kurator'));

    await waitFor(() => expect(ApiService.submitStory).toHaveBeenCalledTimes(1));
    expect(ApiService.submitStory.mock.calls[0][0]).toMatchObject({
      title: 'Legenda Curug Omas', type: 'legenda', region_code: '32.17.01', oral_knowledge: false,
      sources: [{ kind: 'lainnya', url_or_ref: 'Wawancara Pak Dede, pemandu Lembang' }],
    });
    // setelah terkirim, form dikosongkan untuk kisah berikutnya
    await waitFor(() => expect(screen.getByPlaceholderText('Contoh: Asal Usul Situ Patenggang').props.value).toBe(''));
  });

  test('banyak sumber dengan jenisnya, titik lokasi, dan foto ikut terkirim (T1, S2, S3)', async () => {
    ApiService.submitStory.mockClear();
    ApiService.searchRegionCodes.mockResolvedValue({ items: [{ code: '32.17.01', name: 'Lembang', kabkota: 'Kabupaten Bandung Barat' }] });
    ApiService.submitStory.mockResolvedValue({ id: 'sub_2', status: 'in_review' });
    await render(<KirimKisahScreen navigation={navigation} route={{}} />);

    await fireEvent.changeText(screen.getByPlaceholderText('Contoh: Asal Usul Situ Patenggang'), 'Legenda Curug Omas');
    await fireEvent.press(screen.getByText('Legenda'));
    await fireEvent.changeText(screen.getByPlaceholderText('Ketik nama kecamatan...'), 'Lemb');
    await fireEvent.press(await screen.findByText('Lembang', {}, { timeout: 2000 }));
    await fireEvent.changeText(screen.getByPlaceholderText(/Ceritakan kisahnya/), 'Air terjun ini dikisahkan warga. '.repeat(6));
    await fireEvent.changeText(screen.getByLabelText('Sumber 1'), 'https://id.wikipedia.org/wiki/Curug_Omas');
    await fireEvent.press(screen.getByText('Tambah sumber'));
    await fireEvent.changeText(screen.getByLabelText('Sumber 2'), 'Pak Dede, pemandu');
    await fireEvent.press(screen.getAllByText('Wawancara warga')[1]);
    await fireEvent.changeText(screen.getByLabelText('Titik lokasi (opsional)'), '-6.8143, 107.6510');
    await fireEvent.changeText(screen.getByLabelText('Link foto (opsional)'), 'https://contoh.id/curug.jpg');

    // foto tanpa pemilik ditolak
    await fireEvent.press(screen.getByText('Kirim ke Kurator'));
    expect(await screen.findByText('Tulis siapa yang memotret atau pemilik foto')).toBeTruthy();
    expect(ApiService.submitStory).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByLabelText('Pemilik atau pembuat foto'), 'Dede Suhendar');
    await fireEvent.press(screen.getByText('Kirim ke Kurator'));
    await waitFor(() => expect(ApiService.submitStory).toHaveBeenCalledTimes(1));
    expect(ApiService.submitStory.mock.calls[0][0]).toMatchObject({
      lat: -6.8143, lon: 107.651,
      sources: [
        { kind: 'wikipedia', url_or_ref: 'https://id.wikipedia.org/wiki/Curug_Omas' },
        { kind: 'wawancara_warga', url_or_ref: 'Pak Dede, pemandu' },
      ],
      image_url: 'https://contoh.id/curug.jpg', image_credit: 'Dede Suhendar', image_license: null,
    });
  });

  test('pengingat kecamatan asal tampil kalau profil belum mengisinya (S5)', async () => {
    await render(<KirimKisahScreen navigation={navigation} route={{}} />);
    expect(screen.queryByText(/Kecamatan asalmu belum diisi/)).toBeNull();

    mockUser.current = { id: 'usr_1', home_region_code: null };
    await render(<KirimKisahScreen navigation={navigation} route={{}} />);
    await fireEvent.press(screen.getByText(/Kecamatan asalmu belum diisi/));
    expect(navigation.navigate).toHaveBeenCalledWith('ProfilTab', { screen: 'EditProfil', initial: false });
    mockUser.current = { id: 'usr_1', home_region_code: '32.73.01' };
  });

  test('revisi yang gagal dikirim memberi tahu bahwa perubahan tersimpan sebagai draf (S6)', async () => {
    const err = Object.assign(new Error('Isi kisah minimal 150 karakter'), { tersimpanSebagaiDraf: true });
    ApiService.resubmitStory.mockRejectedValueOnce(err);
    const kiriman = {
      id: 'sub_9', title: 'Legenda Curug Omas', type: 'legenda', region_code: '32.17.01', oral_knowledge: true,
      body: 'Air terjun ini dikisahkan warga. '.repeat(6), sources: [], review: { reason: 'Tambah sumber' },
    };
    await render(<KirimKisahScreen navigation={navigation} route={{ params: { kiriman } }} />);
    expect(screen.getByText('Kec 32.17.01, Kota Bandung')).toBeTruthy();
    await fireEvent.press(screen.getByText('Kirim Revisi ke Kurator'));
    expect(await screen.findByText(/tersimpan sebagai draf/)).toBeTruthy();
  });
});

describe('useUkuranNavbar: ukuran navbar mengikuti perangkat', () => {
  const pasang = (width, bottom) => {
    useWindowDimensions.mockReturnValue({ width, height: 800, scale: 2, fontScale: 1 });
    useSafeAreaInsets.mockReturnValue({ top: 24, bottom, left: 0, right: 0 });
  };

  test('HP bersudut membulat (ada garis gestur): bentuk pil dan berdiri di atas area aman', async () => {
    pasang(412, 24);
    const { result } = await renderHook(() => useUkuranNavbar());
    expect(result.current.radius).toBe(result.current.tinggi / 2);
    expect(result.current.bawah).toBe(30);
  });

  test('layar bersudut siku: lengkung lebih kecil; layar lebar: navbar dibatasi lebar konten', async () => {
    pasang(360, 0);
    const kecil = (await renderHook(() => useUkuranNavbar())).result.current;
    expect(kecil.radius).toBeLessThan(kecil.tinggi / 2);

    pasang(1280, 0);
    const lebar = (await renderHook(() => useUkuranNavbar())).result.current;
    expect(lebar.lebar).toBeLessThanOrEqual(560);
    expect(lebar.kiri * 2 + lebar.lebar).toBeCloseTo(1280, 0);
  });
});

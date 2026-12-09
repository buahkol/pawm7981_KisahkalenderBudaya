// Uji susunan Beranda (Populer, Sorotan, Kisah Terbaru) dan urutan Populer/Terbaru di Jelajah.
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import BerandaScreen from '../src/screens/BerandaScreen';
import JelajahScreen from '../src/screens/JelajahScreen';
import ApiService from '../src/services/ApiService';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ goBack: jest.fn() }) }));
jest.mock('../src/utils/useWisata', () => () => () => false);
const mockPeran = { current: 'contributor' };
jest.mock('../src/context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'usr_1', role: mockPeran.current } }) }));
jest.mock('../src/services/ApiService', () => ({
  __esModule: true,
  default: { getStories: jest.fn(), getAcaraSorotan: jest.fn(), getRegions: jest.fn(), getTopAuthors: jest.fn() },
}));

const kisah = (id, title, extra = {}) => ({
  id, title, type: 'legenda', author_display: 'Warga', published_at: '2026-12-01T00:00:00Z', ...extra,
});
const POPULER = [kisah('sty_p1', 'Sangkuriang'), kisah('sty_p2', 'Situ Patenggang')];
const TERBARU = [kisah('sty_t1', 'Kisah Warga Baru', { published_at: '2026-12-09T00:00:00Z' })];

beforeEach(() => {
  jest.clearAllMocks();
  ApiService.getStories.mockImplementation(async ({ sort }) => ({ items: sort === 'newest' ? TERBARU : POPULER }));
  ApiService.getAcaraSorotan.mockResolvedValue({ items: [] });
  ApiService.getRegions.mockResolvedValue({ items: [] });
  ApiService.getTopAuthors.mockResolvedValue({ items: [] });
});

describe('<BerandaScreen />', () => {
  const navigation = { navigate: jest.fn() };

  test('memuat 5 kisah populer dan 5 kisah terbaru, tanpa bagian Rekomendasi', async () => {
    await render(<BerandaScreen navigation={navigation} />);
    expect(await screen.findByText('Kisah Terbaru')).toBeTruthy();
    expect(ApiService.getStories).toHaveBeenCalledWith({ sort: 'popular', limit: 5 });
    expect(ApiService.getStories).toHaveBeenCalledWith({ sort: 'newest', limit: 5 });
    expect(screen.getByText('Populer Minggu Ini')).toBeTruthy();
    expect(screen.getByText('Sangkuriang')).toBeTruthy();
    // kisah warga yang baru terbit tampil walau skornya belum masuk Populer
    expect(screen.getByText('Kisah Warga Baru')).toBeTruthy();
    expect(screen.queryByText('Rekomendasi')).toBeNull();
  });

  test('"Lihat semua" membuka Jelajah dengan urutan bagiannya', async () => {
    await render(<BerandaScreen navigation={navigation} />);
    await screen.findByText('Kisah Terbaru');
    const [lihatPopuler, lihatTerbaru] = screen.getAllByLabelText('Lihat semua');
    await fireEvent.press(lihatPopuler);
    expect(navigation.navigate).toHaveBeenLastCalledWith('Jelajah', { urutan: 'popular' });
    await fireEvent.press(lihatTerbaru);
    expect(navigation.navigate).toHaveBeenLastCalledWith('Jelajah', { urutan: 'newest' });
  });

  test('tanpa kisah baru, bagian Kisah Terbaru tidak tampil; tanpa kisah sama sekali, pesan kosong', async () => {
    ApiService.getStories.mockImplementation(async ({ sort }) => ({ items: sort === 'newest' ? [] : POPULER }));
    await render(<BerandaScreen navigation={navigation} />);
    expect(await screen.findByText('Populer Minggu Ini')).toBeTruthy();
    expect(screen.queryByText('Kisah Terbaru')).toBeNull();

    ApiService.getStories.mockResolvedValue({ items: [] });
    await render(<BerandaScreen navigation={navigation} />);
    expect(await screen.findByText('Belum ada kisah.')).toBeTruthy();
  });

  test('salah satu permintaan gagal: pesan error dengan Coba lagi', async () => {
    ApiService.getStories.mockImplementation(async ({ sort }) => {
      if (sort === 'newest') throw new Error('Server sedang tidak bisa dihubungi. Coba lagi nanti.');
      return { items: POPULER };
    });
    await render(<BerandaScreen navigation={navigation} />);
    expect(await screen.findByText('Server sedang tidak bisa dihubungi. Coba lagi nanti.')).toBeTruthy();
  });
});

describe('<BerandaScreen /> Sorotan dan peran', () => {
  const navigation = { navigate: jest.fn() };
  afterEach(() => { mockPeran.current = 'contributor'; });

  test('penyelenggara diajak memasang Sorotan, kurator tidak (kurator tidak bisa memesan)', async () => {
    await render(<BerandaScreen navigation={navigation} />);
    expect(await screen.findByText('Punya acara budaya?')).toBeTruthy();

    mockPeran.current = 'curator';
    await render(<BerandaScreen navigation={navigation} />);
    await screen.findByText('Kisah Terbaru');
    expect(screen.queryByText('Punya acara budaya?')).toBeNull();
  });
});

describe('<JelajahScreen /> urutan Populer | Terbaru', () => {
  const navigation = { navigate: jest.fn() };
  const sortTerakhir = () => ApiService.getStories.mock.calls.at(-1)[0].sort;

  test('tanpa parameter memakai Populer, lalu bisa diganti ke Terbaru', async () => {
    await render(<JelajahScreen navigation={navigation} route={{}} />);
    await waitFor(() => expect(ApiService.getStories).toHaveBeenCalled(), { timeout: 2000 });
    expect(sortTerakhir()).toBe('popular');
    expect(screen.getByRole('radio', { name: 'Populer' }).props.accessibilityState.selected).toBe(true);

    await fireEvent.press(screen.getByText('Terbaru'));
    await waitFor(() => expect(sortTerakhir()).toBe('newest'), { timeout: 2000 });
    expect(await screen.findByText('Kisah Warga Baru')).toBeTruthy();
  });

  test('dibuka dari "Lihat semua" Kisah Terbaru langsung memakai urutan Terbaru', async () => {
    await render(<JelajahScreen navigation={navigation} route={{ params: { urutan: 'newest' } }} />);
    await waitFor(() => expect(ApiService.getStories).toHaveBeenCalled(), { timeout: 2000 });
    expect(ApiService.getStories.mock.calls.every(([p]) => p.sort === 'newest')).toBe(true);
  });

  test('params berubah saat layar masih terbuka: urutan ikut berubah', async () => {
    const { rerender } = await render(<JelajahScreen navigation={navigation} route={{ params: { urutan: 'popular' } }} />);
    await waitFor(() => expect(sortTerakhir()).toBe('popular'), { timeout: 2000 });
    await rerender(<JelajahScreen navigation={navigation} route={{ params: { urutan: 'newest' } }} />);
    await waitFor(() => expect(sortTerakhir()).toBe('newest'), { timeout: 2000 });
  });
});

describe('<JelajahScreen /> Teratas, saringan, dan Penulis teratas', () => {
  const navigation = { navigate: jest.fn() };
  const panggilanTerakhir = () => ApiService.getStories.mock.calls.at(-1)[0];

  test('urutan Teratas mengirim sort=top', async () => {
    await render(<JelajahScreen navigation={navigation} route={{}} />);
    await waitFor(() => expect(ApiService.getStories).toHaveBeenCalled(), { timeout: 2000 });
    await fireEvent.press(screen.getByText('Teratas'));
    await waitFor(() => expect(panggilanTerakhir().sort).toBe('top'), { timeout: 2000 });
  });

  test('saringan tulisan warga dan penulis setempat bisa dinyalakan dan dimatikan', async () => {
    await render(<JelajahScreen navigation={navigation} route={{}} />);
    await waitFor(() => expect(ApiService.getStories).toHaveBeenCalled(), { timeout: 2000 });
    expect(panggilanTerakhir().origin).toBeUndefined();
    await fireEvent.press(screen.getByText('Tulisan warga'));
    await waitFor(() => expect(panggilanTerakhir().origin).toBe('community'), { timeout: 2000 });
    await fireEvent.press(screen.getByText('Penulis setempat'));
    await waitFor(() => expect(panggilanTerakhir().local_only).toBe(true), { timeout: 2000 });
    await fireEvent.press(screen.getByText('Tulisan warga'));
    await waitFor(() => expect(panggilanTerakhir().origin).toBeUndefined(), { timeout: 2000 });
    expect(panggilanTerakhir().local_only).toBe(true);
  });

  test('Penulis teratas tampil dan membuka profil publik', async () => {
    ApiService.getTopAuthors.mockResolvedValue({ items: [
      { id: 'usr_9', display_name: 'Usagi', euy_points: 62, trust: { level: 3, name: 'Penutur', next_at: 150 } },
    ] });
    await render(<JelajahScreen navigation={navigation} route={{}} />);
    await fireEvent.press(await screen.findByText('1. Usagi'));
    expect(navigation.navigate).toHaveBeenCalledWith('ProfilPengguna', { id: 'usr_9' });
    expect(screen.getByText('Penutur · 62 EP')).toBeTruthy();
  });

  test('Penulis teratas gagal dimuat (backend lama): bagiannya disembunyikan', async () => {
    ApiService.getTopAuthors.mockRejectedValue(new Error('404'));
    await render(<JelajahScreen navigation={navigation} route={{}} />);
    await waitFor(() => expect(ApiService.getStories).toHaveBeenCalled(), { timeout: 2000 });
    expect(screen.queryByText('Penulis teratas')).toBeNull();
  });
});

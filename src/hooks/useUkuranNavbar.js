// Ukuran navbar bawah (tab bar pil), dihitung dari layar perangkat:
// - lebar   : jarak ke tepi kiri/kanan ikut lebar layar (16-32); di tablet/web navbar
//             dibatasi LEBAR_MAKS supaya tidak terlalu panjang.
// - lengkung: perangkat bersudut layar membulat (ada home indicator / navigasi gestur,
//             insets.bottom > 0) dapat bentuk pil penuh supaya selaras dengan sudut layar;
//             perangkat bersudut siku dapat lengkung lebih kecil.
// - posisi  : berdiri di atas area aman bawah, tidak menimpa home indicator.
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const LEBAR_MAKS = 560;
const batasi = (n, min, maks) => Math.min(Math.max(n, min), maks);

export default function useUkuranNavbar() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const sisi = Math.round(batasi(width * 0.04, 16, 32)); // jarak ke tepi kiri & kanan
  const lebar = Math.min(width - sisi * 2, LEBAR_MAKS);
  const kiri = Math.round((width - lebar) / 2);
  const tinggi = width < 360 ? 56 : 60;
  // di atas area aman (garis gestur / home indicator) plus sedikit celah
  const bawah = insets.bottom > 0 ? insets.bottom + 6 : 12;
  const sudutMembulat = insets.bottom > 0;
  const radius = sudutMembulat ? tinggi / 2 : Math.round(batasi(width * 0.05, 16, 24));

  return { kiri, lebar, tinggi, bawah, radius };
}

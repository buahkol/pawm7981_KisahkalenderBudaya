// Ukuran navbar bawah, dihitung dari layar perangkat:
// - lebar   : ada jarak ke tepi kiri/kanan yang ikut lebar layar (16-32), tapi tidak melebihi lebar konten
//             (halaman.lebarMaks), jadi di tablet/web navbar sejajar dengan isi halaman.
// - lengkung: perangkat bersudut layar membulat (ada home indicator / navigasi gestur,
//             insets.bottom > 0) dapat bentuk pil penuh supaya sejajar dengan sudut layar;
//             perangkat bersudut siku dapat lengkung lebih kecil.
// - posisi  : berdiri di atas area aman bawah, tidak menimpa home indicator.
// Layar juga memakai `ruangBawah` supaya isi paling bawah tidak tertutup navbar.
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { halaman } from '../theme';

const batasi = (n, min, maks) => Math.min(Math.max(n, min), maks);

export default function useUkuranNavbar() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const pinggir = Math.round(batasi(width * 0.02, 12, 24)); // jarak ke tepi bawah
  const sisi = Math.round(batasi(width * 0.03, 16, 32)); // jarak ke tepi kiri & kanan
  const lebar = Math.min(width - sisi * 2, halaman.lebarMaks - sisi * 2);
  const kiri = Math.round((width - lebar) / 2);
  const tinggi = width < 360 ? 62 : 68;
  // di atas area aman (garis gestur / home indicator) plus sedikit celah
  const bawah = insets.bottom > 0 ? insets.bottom + 8 : pinggir;
  const sudutMembulat = insets.bottom > 0;
  const radius = sudutMembulat ? tinggi / 2 : Math.round(batasi(width * 0.05, 16, 24));

  return { kiri, lebar, tinggi, bawah, radius, ruangBawah: bawah + tinggi + 24 };
}

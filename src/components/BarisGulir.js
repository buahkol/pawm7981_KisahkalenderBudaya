// Baris yang bisa digeser ke samping dan menempel sampai tepi layar (full-bleed).
// Kartu atau chip tidak terpotong di batas kolom konten; jarak awalnya tetap sejajar dengan konten
// dan dihitung dari lebar layar, jadi pas di HP sempit maupun layar lebar.
import { ScrollView, useWindowDimensions } from 'react-native';
import { halaman } from '../theme';

export default function BarisGulir({ gap = 10, children }) {
  const { width } = useWindowDimensions();
  const kolom = Math.min(width, halaman.lebarMaks);
  // jarak dari tepi layar ke tepi konten, ditambah jarak pinggir kolom
  const sisi = (width - kolom) / 2 + halaman.pinggir;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -sisi }}
      contentContainerStyle={{ gap, paddingHorizontal: sisi }}
    >
      {children}
    </ScrollView>
  );
}

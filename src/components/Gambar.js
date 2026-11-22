// Kotak cokelat dengan ikon gambar (placeholder, sama seperti di Figma)
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { warna } from '../theme';

export default function Gambar({ ukuran = 72, tinggi, bulat = false, style }) {
  const h = tinggi || ukuran;
  return (
    <View
      style={[{
        width: tinggi ? '100%' : ukuran, height: h, backgroundColor: warna.cokelat,
        borderRadius: bulat ? h / 2 : 12, alignItems: 'center', justifyContent: 'center',
      }, style]}
    >
      <Feather name="image" size={Math.min(h, ukuran) * 0.38} color={warna.krem} />
    </View>
  );
}

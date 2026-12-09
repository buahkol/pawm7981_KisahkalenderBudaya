// Kotak pengganti foto. Dengan jenis (legenda, sejarah, tradisi, kuliner), ikonnya ikon jenis itu
// berwarna jenisnya, supaya kisah tanpa foto tetap bisa dikenali sekilas. Tanpa jenis: ikon gambar.
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { warna, JENIS_KISAH } from '../theme';

export default function Gambar({ ukuran = 72, tinggi, bulat = false, jenis, style }) {
  const h = tinggi || ukuran;
  const j = jenis ? JENIS_KISAH.find((x) => x.value === jenis) : null;
  return (
    <View
      style={[{
        width: tinggi ? '100%' : ukuran, height: h, backgroundColor: warna.biruMuda,
        borderRadius: bulat ? h / 2 : 12, alignItems: 'center', justifyContent: 'center',
      }, style]}
    >
      <Feather name={j ? j.ikon : 'image'} size={Math.min(h, ukuran) * 0.38} color={j ? j.warna : warna.primer} />
    </View>
  );
}

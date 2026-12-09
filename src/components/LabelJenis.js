// Label jenis kisah: pil kecil dengan ikon dan warna khas tiap jenis (sama dengan kategori di Beranda)
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Teks from './Teks';
import { warna, JENIS_KISAH } from '../theme';

export default function LabelJenis({ jenis, terang = false }) {
  const j = JENIS_KISAH.find((x) => x.value === jenis);
  const w = j?.warna || warna.sekunder;
  return (
    <View style={{
      alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4,
      backgroundColor: terang ? 'rgba(255,255,255,0.92)' : warna.abuInput,
      borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3,
    }}>
      {j && <Feather name={j.ikon} size={11} color={w} />}
      <Teks tebal="semibold" ukuran={11} warna={warna.gelap}>{j?.label || jenis}</Teks>
    </View>
  );
}

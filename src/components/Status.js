// Tampilan saat memuat, error, atau kosong. Dipakai di banyak layar.
import { View, ActivityIndicator } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Teks from './Teks';
import Tombol from './Tombol';
import { warna, m3 } from '../theme';

export function Memuat() {
  return (
    <View style={{ paddingVertical: 40, alignItems: 'center' }}>
      <ActivityIndicator size="large" color={m3.warna.primary} />
    </View>
  );
}

export function PesanError({ pesan, onCobaLagi }) {
  return (
    <View style={{ paddingVertical: 24, alignItems: 'center', gap: 10 }}>
      <Feather name="wifi-off" size={28} color={warna.redup} />
      <Teks warna={warna.redup} style={{ textAlign: 'center' }}>{pesan}</Teks>
      {onCobaLagi && <Tombol label="Coba lagi" sekunder onPress={onCobaLagi} />}
    </View>
  );
}

export function Kosong({ ikon = 'inbox', pesan }) {
  return (
    <View style={{ paddingVertical: 32, alignItems: 'center', gap: 8 }}>
      <Feather name={ikon} size={28} color={warna.redup} />
      <Teks warna={warna.redup} style={{ textAlign: 'center' }}>{pesan}</Teks>
    </View>
  );
}

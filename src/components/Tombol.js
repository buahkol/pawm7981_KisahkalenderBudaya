// Tombol pil: utama (biru) atau sekunder (garis tipis, teks biru). Bisa diberi ikon Feather dan status loading.
import { Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Teks from './Teks';
import { warna, bayangan } from '../theme';

export default function Tombol({ label, onPress, ikon, sekunder = false, loading = false, disabled = false }) {
  const w = sekunder ? warna.primer : warna.putih;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.tombol,
        sekunder ? styles.sekunder : styles.utama,
        pressed && (sekunder ? { backgroundColor: warna.es } : { backgroundColor: warna.primerTerang }),
        disabled && { opacity: 0.5 },
      ]}
    >
      {loading ? <ActivityIndicator color={w} /> : (
        <>
          {ikon && <Feather name={ikon} size={18} color={w} />}
          <Teks tebal="semibold" ukuran={15} warna={w}>{label}</Teks>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tombol: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 13, paddingHorizontal: 18, borderRadius: 999, minHeight: 48,
  },
  utama: { backgroundColor: warna.primer, ...bayangan.kecil },
  sekunder: { borderWidth: 1, borderColor: warna.garis, backgroundColor: warna.putih },
});

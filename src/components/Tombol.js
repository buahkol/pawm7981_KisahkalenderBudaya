// Tombol utama (cokelat) atau sekunder (garis). Bisa diberi ikon Feather dan status loading.
import { Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Teks from './Teks';
import { warna } from '../theme';

export default function Tombol({ label, onPress, ikon, sekunder = false, loading = false, disabled = false }) {
  const w = sekunder ? warna.cokelat : warna.putih;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.tombol,
        sekunder ? styles.sekunder : styles.utama,
        (pressed || disabled) && { opacity: 0.7 },
      ]}
    >
      {loading ? <ActivityIndicator color={w} /> : (
        <>
          {ikon && <Feather name={ikon} size={18} color={w} />}
          <Teks tebal="bold" ukuran={15} warna={w}>{label}</Teks>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tombol: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14, borderRadius: 24, minHeight: 50,
  },
  utama: { backgroundColor: warna.cokelat },
  sekunder: { borderWidth: 1.5, borderColor: warna.cokelat },
});

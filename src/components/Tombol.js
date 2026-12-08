// Tombol M3: terisi (utama), tonal, atau sekunder (berisi putih krem, tanpa garis tepi). Tinggi 48dp, bentuk pil.
// Keadaan tekan memakai state layer 10%, bukan perubahan opasitas.
import { Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Teks from './Teks';
import { m3 } from '../theme';

const c = m3.warna;
const VARIAN = {
  terisi: { bg: c.primary, fg: c.onPrimary, layer: c.onPrimary },
  tonal: { bg: c.secondaryContainer, fg: c.onSecondaryContainer, layer: c.onSecondaryContainer },
  outlined: { bg: '#FFFCF6', fg: c.primary, layer: c.primary },
};

export default function Tombol({ label, onPress, ikon, sekunder = false, tonal = false, loading = false, disabled = false }) {
  const v = VARIAN[sekunder ? 'outlined' : tonal ? 'tonal' : 'terisi'];
  const mati = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={mati}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.tombol,
        { backgroundColor: v.bg },
        v.garis && { borderWidth: 1, borderColor: v.garis },
        mati && !loading && styles.mati,
        pressed && !mati && { backgroundColor: mix(v.bg, v.layer, m3.keadaan.tekan) },
      ]}
    >
      {loading ? <ActivityIndicator color={v.fg} /> : (
        <>
          {ikon && <Feather name={ikon} size={18} color={v.fg} />}
          <Teks gaya="labelLarge" tebal="bold" warna={v.fg}>{label}</Teks>
        </>
      )}
    </Pressable>
  );
}

// Campur warna wadah dengan warna lapisan keadaan (hex #RRGGBB atau 'transparent')
function mix(bg, layer, a) {
  if (bg === 'transparent') return hexA(layer, a);
  const [r1, g1, b1] = rgb(bg); const [r2, g2, b2] = rgb(layer);
  const m = (x, y) => Math.round(x + (y - x) * a);
  return `rgb(${m(r1, r2)},${m(g1, g2)},${m(b1, b2)})`;
}
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hexA = (h, a) => `rgba(${rgb(h).join(',')},${a})`;

const styles = StyleSheet.create({
  tombol: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingHorizontal: 24, minHeight: 48, borderRadius: m3.bentuk.penuh,
  },
  mati: { opacity: 0.38 },
});

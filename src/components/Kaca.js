// Bahan "kaca" untuk kartu: blur kuat, lapisan putih tipis, kilau diagonal, dan garis tepi terang.
// Efek blur baru terlihat kalau di belakang kartu ada bentuk bertepi tajam (lihat LatarKaca).
// Taruh <LapisanKaca /> sebagai anak pertama wadah yang punya borderRadius dan overflow: 'hidden'.
import { View, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

export const KACA_TEPI = 'rgba(255,255,255,0.7)';

export function LapisanKaca({ intensitas = 90, putih = 0.28 }) {
  return (
    <>
      <BlurView intensity={intensitas} tint="light" style={StyleSheet.absoluteFill} pointerEvents="none" />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(255,255,255,${putih})` }]} />
      {/* kilau diagonal: terang di sudut kiri atas, memudar ke kanan bawah */}
      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.55)', 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0.18)']}
        locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 14, right: 14, height: 1, backgroundColor: 'rgba(255,255,255,0.95)' }} />
    </>
  );
}

// Wadah kaca siap pakai untuk konten yang tidak butuh Pressable
export default function Kaca({ radius = 16, style, children, ...props }) {
  return (
    <View style={[{ borderRadius: radius, overflow: 'hidden', borderWidth: 1, borderColor: KACA_TEPI }, style]} {...props}>
      <LapisanKaca />
      {children}
    </View>
  );
}

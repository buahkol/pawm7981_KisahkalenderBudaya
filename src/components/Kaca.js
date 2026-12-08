// Bahan "kaca" untuk kartu: blur + lapisan putih tembus pandang + garis tepi terang.
// Taruh <LapisanKaca /> sebagai anak pertama wadah yang punya borderRadius dan overflow: 'hidden'.
import { View, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';

export const KACA_TEPI = 'rgba(255,255,255,0.8)';

export function LapisanKaca({ intensitas = 45, putih = 0.5 }) {
  return (
    <>
      <BlurView intensity={intensitas} tint="light" style={StyleSheet.absoluteFill} pointerEvents="none" />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(255,255,255,${putih})` }]} />
      {/* kilau tipis di tepi atas, seperti pantulan cahaya pada kaca */}
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 12, right: 12, height: 1, backgroundColor: 'rgba(255,255,255,0.95)' }} />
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

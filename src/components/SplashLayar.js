// Layar pembuka di dalam app: navy dengan logo, nama, dan slogan yang muncul perlahan.
// Splash native (app.json) tidak tampil di Expo Go, jadi layar ini yang terlihat saat app dibuka.
// Tetap tampil sampai `siap` (sesi login sudah dibaca) dan minimal MINIMAL_MS, lalu memudar.
import { useEffect, useState } from 'react';
import { View, Image, Animated, Easing, ActivityIndicator, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Teks from './Teks';
import { warna } from '../theme';

const MINIMAL_MS = 1400;
const logo = require('../../assets/logo.png');

export default function SplashLayar({ siap, onSelesai }) {
  const [masuk] = useState(() => new Animated.Value(0));
  const [tampil] = useState(() => new Animated.Value(1));
  const [minimalLewat, setMinimalLewat] = useState(false);

  useEffect(() => {
    Animated.timing(masuk, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    const t = setTimeout(() => setMinimalLewat(true), MINIMAL_MS);
    return () => clearTimeout(t);
  }, [masuk]);

  useEffect(() => {
    if (!siap || !minimalLewat) return;
    Animated.timing(tampil, { toValue: 0, duration: 380, easing: Easing.in(Easing.quad), useNativeDriver: true })
      .start(({ finished }) => { if (finished) onSelesai(); });
  }, [siap, minimalLewat, tampil, onSelesai]);

  const naik = masuk.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });
  const skala = masuk.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.latar, { opacity: tampil }]}
      accessibilityLabel="Kisah & Kalender Budaya sedang dibuka">
      <StatusBar style="light" />
      {/* Hiasan lingkaran tipis, seperti riak dari logo */}
      <View pointerEvents="none" style={[styles.riak, { width: 520, height: 520, borderRadius: 260 }]} />
      <View pointerEvents="none" style={[styles.riak, { width: 360, height: 360, borderRadius: 180 }]} />
      <Animated.View style={{ alignItems: 'center', opacity: masuk, transform: [{ translateY: naik }, { scale: skala }] }}>
        <Image source={logo} style={styles.logo} resizeMode="contain" />
        <Teks tebal="judul" ukuran={28} warna={warna.putih} style={{ marginTop: 8 }}>Kisah & Kalender</Teks>
        <Teks tebal="judul" ukuran={28} warna={warna.putih} style={{ marginTop: -4 }}>Budaya</Teks>
        <Teks ukuran={13} warna="rgba(255,255,255,0.72)" style={{ marginTop: 10 }}>
          Cerita dan acara budaya Bandung Raya
        </Teks>
      </Animated.View>
      <View style={styles.bawah}>
        {!siap && <ActivityIndicator color="rgba(255,255,255,0.8)" />}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  latar: { backgroundColor: warna.navy, alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  riak: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' },
  logo: { width: 132, height: 132 },
  bawah: { position: 'absolute', bottom: 64, height: 24 },
});

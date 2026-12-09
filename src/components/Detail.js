// Potongan tata letak layar detail (pola "Villa Detail" di Stitch), dipakai Detail Kisah dan Detail Acara.
import { useState } from 'react';
import { View, Image, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Teks from './Teks';
import TombolKembali from './TombolKembali';
import { useFotoUri } from './FotoAcara';
import { warna, bayangan } from '../theme';

// Header: tombol kembali bulat, judul satu baris, dan (opsional) tombol ikon di kanan
export function HeaderDetail({ judul, ikonKanan, warnaIkonKanan = warna.gelap, labelKanan, onKanan, memuatKanan = false }) {
  return (
    <View style={styles.header}>
      <TombolKembali />
      <Teks tebal="judulSedang" ukuran={18} numberOfLines={1} style={{ flex: 1 }}>{judul}</Teks>
      {ikonKanan ? (
        <Pressable onPress={onKanan} disabled={memuatKanan} accessibilityRole="button" accessibilityLabel={labelKanan}
          style={({ pressed }) => [styles.tombolIkon, pressed && { backgroundColor: warna.abuInput }]}>
          {memuatKanan ? <ActivityIndicator size="small" color={warnaIkonKanan} />
            : <Feather name={ikonKanan} size={19} color={warnaIkonKanan} />}
        </Pressable>
      ) : null}
    </View>
  );
}

// Foto besar selebar layar dengan gradasi putih di bawah. Tanpa foto (atau gagal dimuat):
// kotak biru muda berisi ikon, atau `cadangan` kalau diberikan.
export function FotoHero({ url, label, ikon = 'image', cadangan }) {
  const uri = useFotoUri(url);
  const [uriGagal, setUriGagal] = useState(null);
  const ada = Boolean(uri) && uriGagal !== uri;
  if (!ada) {
    return cadangan || (
      <View style={[styles.hero, styles.heroKosong]}>
        <Feather name={ikon} size={40} color={warna.primer} />
      </View>
    );
  }
  return (
    <View style={styles.hero}>
      <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover"
        onError={() => setUriGagal(uri)} accessibilityLabel={label} />
      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.4)', warna.putih]}
        locations={[0, 0.5, 1]} style={styles.pudar} />
    </View>
  );
}

// Tombol pil biru kecil dengan ikon (mis. "Lihat peta"), seperti tombol Directions di Stitch
export function TombolPil({ label, ikon, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => [styles.pil, pressed && { backgroundColor: warna.primerTerang }]}>
      <Feather name={ikon} size={14} color={warna.putih} />
      <Teks tebal="semibold" ukuran={12} warna={warna.putih}>{label}</Teks>
    </Pressable>
  );
}

// Judul bagian (title-md Instrument Sans) dengan isi di bawahnya
export function Bagian({ judul, kanan, children }) {
  return (
    <View style={{ gap: 10 }}>
      <View style={styles.judulBagian}>
        <Teks tebal="judulSedang" ukuran={17}>{judul}</Teks>
        {kanan}
      </View>
      {children}
    </View>
  );
}

// Grid kotak info (kotak "Our Facilities" di Stitch). items: [{ ikon, warna, label, nilai }]
export function GridInfo({ items }) {
  return (
    <View style={styles.grid}>
      {items.map((it) => (
        <View key={it.label} style={styles.kotak}>
          <Feather name={it.ikon} size={20} color={it.warna} />
          <View>
            <Teks tebal="judulSedang" ukuran={15} numberOfLines={1}>{it.nilai}</Teks>
            <Teks tebal="medium" ukuran={10} warna={warna.redup} numberOfLines={1}>{it.label}</Teks>
          </View>
        </View>
      ))}
    </View>
  );
}

// Tautan Google Maps ke satu titik
export function tautanPeta(lat, lon) {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tombolIkon: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: warna.putih, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(193,198,214,0.5)', ...bayangan.kecil,
  },
  hero: { height: 224, marginHorizontal: -16, overflow: 'hidden', backgroundColor: warna.biruMuda },
  heroKosong: { height: 150, marginHorizontal: 0, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  pudar: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 80 },
  pil: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 999, backgroundColor: warna.primer, ...bayangan.kecil,
  },
  judulBagian: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grid: { flexDirection: 'row', gap: 8 },
  kotak: {
    flex: 1, gap: 8, padding: 10, borderRadius: 16, backgroundColor: warna.abuInput,
    borderWidth: 1, borderColor: 'rgba(193,198,214,0.25)',
  },
});

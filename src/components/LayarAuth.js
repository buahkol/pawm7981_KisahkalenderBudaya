// Kerangka layar Masuk & Daftar: bagian atas navy (logo, nama, slogan) dan lembar putih
// bersudut bulat yang menumpuk di atasnya berisi formulir (pola lembar di Detail Kisah).
//   besar: bagian atas tinggi dengan daftar fitur (Masuk); kecil untuk Daftar (ada tombol kembali)
import { View, Image, ScrollView, KeyboardAvoidingView, Pressable, Platform, StyleSheet, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Teks from './Teks';
import { warna } from '../theme';

const logo = require('../../assets/logo.png');

const FITUR = [
  { ikon: 'book-open', label: 'Kisah dikurasi' },
  { ikon: 'calendar', label: 'Kalender acara' },
  { ikon: 'map-pin', label: 'Wisata sekitar' },
];

export default function LayarAuth({ besar = false, kembali, judul, subjudul, children }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const navigation = useNavigation();

  return (
    <KeyboardAvoidingView style={styles.latar} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" bounces={false}>
        <View style={[styles.atas, { paddingTop: insets.top + 16, minHeight: besar ? Math.min(height * 0.44, 380) : undefined }]}>
          {/* Hiasan riak di pojok kanan atas, senada dengan layar pembuka */}
          <View pointerEvents="none" style={[styles.riak, { width: 360, height: 360, borderRadius: 180, top: -150, right: -130 }]} />
          <View pointerEvents="none" style={[styles.riak, { width: 240, height: 240, borderRadius: 120, top: -90, right: -70 }]} />

          {kembali ? (
            <Pressable onPress={() => navigation.goBack()} hitSlop={8} accessibilityRole="button"
              accessibilityLabel={`Kembali ke ${kembali}`} style={styles.kembali}>
              <Feather name="chevron-left" size={22} color={warna.putih} />
            </Pressable>
          ) : null}

          <View style={[styles.merek, !besar && { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
            <Image source={logo} style={besar ? styles.logoBesar : styles.logoKecil} resizeMode="contain" />
            <View style={{ flexShrink: 1 }}>
              <Teks tebal="judul" ukuran={besar ? 28 : 20} warna={warna.putih} style={{ lineHeight: besar ? 33 : 25 }}>
                Kisah & Kalender Budaya
              </Teks>
              <Teks ukuran={13} warna="rgba(255,255,255,0.72)" style={{ marginTop: 4 }}>
                Cerita dan acara budaya Bandung Raya
              </Teks>
            </View>
          </View>

          {besar && (
            <View style={styles.fitur}>
              {FITUR.map((f) => (
                <View key={f.label} style={styles.pilFitur}>
                  <Feather name={f.ikon} size={12} color={warna.es} />
                  <Teks tebal="medium" ukuran={11} warna={warna.es}>{f.label}</Teks>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={[styles.lembar, { paddingBottom: insets.bottom + 24 }]}>
          <View style={{ gap: 4 }}>
            <Teks tebal="judul" ukuran={24}>{judul}</Teks>
            {subjudul ? <Teks ukuran={13} warna={warna.redup}>{subjudul}</Teks> : null}
          </View>
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Pesan error dari server (mis. email/kata sandi salah) di kotak merah muda
export function PesanGagal({ pesan }) {
  if (!pesan) return null;
  return (
    <View style={styles.gagal} accessibilityLiveRegion="polite">
      <Feather name="alert-circle" size={16} color={warna.merah} />
      <Teks tebal="medium" ukuran={12} warna={warna.merah} style={{ flex: 1 }}>{pesan}</Teks>
    </View>
  );
}

// "Belum punya akun? Daftar" di bawah formulir
export function TautanBawah({ teks, aksi, onPress }) {
  return (
    <View style={styles.tautan}>
      <Teks ukuran={13} warna={warna.redup}>{teks} </Teks>
      <Pressable onPress={onPress} hitSlop={8} accessibilityRole="link">
        <Teks tebal="semibold" ukuran={13} warna={warna.primer}>{aksi}</Teks>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  latar: { flex: 1, backgroundColor: warna.navy },
  atas: { backgroundColor: warna.navy, paddingHorizontal: 24, paddingBottom: 52, justifyContent: 'flex-end', overflow: 'hidden', gap: 20 },
  riak: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  kembali: {
    alignSelf: 'flex-start', width: 40, height: 40, borderRadius: 20, marginBottom: -4,
    alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)',
  },
  merek: { gap: 14 },
  logoBesar: { width: 76, height: 76 },
  logoKecil: { width: 52, height: 52 },
  fitur: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pilFitur: {
    flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.1)',
  },
  lembar: {
    flexGrow: 1, marginTop: -28, backgroundColor: warna.putih, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: 24, paddingTop: 28, gap: 16,
  },
  gagal: {
    flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 12,
    backgroundColor: '#FFDAD6',
  },
  tautan: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 4 },
});

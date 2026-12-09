// Kartu acara Sorotan di Beranda: kartu foto tinggi dengan gradasi navy (kartu properti di Stitch).
// Label "SOROTAN · BERBAYAR" selalu tampil supaya pembaca tahu ini promosi berbayar.
import { Pressable, View, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Teks from './Teks';
import FotoAcara from './FotoAcara';
import { warna, bayangan } from '../theme';
import { dariISO, BULAN_PENDEK, formatRentang } from '../utils/tanggal';

export default function KartuSorotan({ acara, onPress, lebar = 224 }) {
  const d = dariISO(acara.start_date);
  return (
    <Pressable onPress={onPress} disabled={!onPress}
      style={({ pressed }) => [styles.kartu, { width: lebar }, pressed && { opacity: 0.9 }]}>
      {/* Foto acara (opsional) sebagai latar; tanpa foto tetap kartu navy polos */}
      <FotoAcara url={acara.image_url} style={StyleSheet.absoluteFill} label={`Foto ${acara.name}`} />
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(22,42,69,0.1)', 'rgba(22,42,69,0.5)', warna.navy]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.atas}>
        <View style={styles.pil}>
          <Feather name="star" size={11} color={warna.amber} />
          <Teks tebal="semibold" ukuran={10} warna={warna.gelap}>SOROTAN · BERBAYAR</Teks>
        </View>
        <View style={styles.tanggal}>
          <Teks tebal="judul" ukuran={16} warna={warna.gelap}>{String(d.getDate()).padStart(2, '0')}</Teks>
          <Teks tebal="semibold" ukuran={9} warna={warna.redup}>{BULAN_PENDEK[d.getMonth()]}</Teks>
        </View>
      </View>
      <View style={{ gap: 8 }}>
        <View style={{ gap: 3 }}>
          <Teks tebal="judul" ukuran={17} warna={warna.putih} numberOfLines={2}>{acara.name}</Teks>
          <View style={styles.baris}>
            <Feather name="map-pin" size={12} color="rgba(255,255,255,0.85)" />
            <Teks ukuran={12} warna="rgba(255,255,255,0.85)" numberOfLines={1} style={{ flex: 1 }}>{acara.location_text}</Teks>
          </View>
        </View>
        <View style={styles.bawah}>
          <View style={{ flex: 1 }}>
            <Teks tebal="medium" ukuran={10} warna="rgba(255,255,255,0.75)">Tanggal</Teks>
            <Teks tebal="semibold" ukuran={12} warna={warna.putih} numberOfLines={1}>
              {formatRentang(acara.start_date, acara.end_date)}
            </Teks>
          </View>
          {onPress && (
            <View style={styles.tombol}>
              <Teks tebal="semibold" ukuran={11} warna={warna.putih}>Lihat</Teks>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kartu: {
    height: 288, backgroundColor: warna.navy, borderRadius: 24, padding: 12,
    justifyContent: 'space-between', overflow: 'hidden', ...bayangan.sedang,
  },
  atas: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  pil: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4,
  },
  tanggal: {
    backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 12, width: 44, height: 46,
    alignItems: 'center', justifyContent: 'center',
  },
  baris: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  bawah: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tombol: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999,
    backgroundColor: 'rgba(22,42,69,0.9)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)',
  },
});

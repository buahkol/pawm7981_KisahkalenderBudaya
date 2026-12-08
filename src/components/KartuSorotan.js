// Kartu acara Sorotan di Beranda: kartu cokelat yang lebih menonjol dari kartu biasa.
// Label "SOROTAN · BERBAYAR" selalu tampil supaya pembaca tahu ini promosi berbayar.
import { Pressable, View, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Teks from './Teks';
import FotoAcara, { urlFotoAman } from './FotoAcara';
import { warna } from '../theme';
import { dariISO, BULAN_PENDEK, formatRentang } from '../utils/tanggal';

export default function KartuSorotan({ acara, onPress, lebar = 260 }) {
  const d = dariISO(acara.start_date);
  return (
    <Pressable onPress={onPress} disabled={!onPress}
      style={({ pressed }) => [styles.kartu, { width: lebar }, pressed && { opacity: 0.85 }]}>
      {/* Foto acara (opsional) sebagai latar, digelapkan supaya teks putih tetap terbaca */}
      <FotoAcara url={acara.image_url} style={StyleSheet.absoluteFill} label={`Foto ${acara.name}`} />
      {urlFotoAman(acara.image_url) && <View pointerEvents="none" style={styles.gelap} />}
      <View style={styles.atas}>
        <View style={styles.label}>
          <Feather name="star" size={10} color={warna.cokelat} />
          <Teks tebal="bold" ukuran={10} warna={warna.cokelat}>SOROTAN · BERBAYAR</Teks>
        </View>
        <View style={styles.tanggal}>
          <Teks tebal="extrabold" ukuran={16} warna={warna.cokelat}>{String(d.getDate()).padStart(2, '0')}</Teks>
          <Teks tebal="bold" ukuran={9} warna={warna.cokelat}>{BULAN_PENDEK[d.getMonth()]}</Teks>
        </View>
      </View>
      <Teks tebal="extrabold" ukuran={16} warna={warna.putih} numberOfLines={2}>{acara.name}</Teks>
      <View style={{ gap: 3 }}>
        <View style={styles.baris}>
          <Feather name="calendar" size={12} color={warna.krem} />
          <Teks ukuran={12} warna={warna.krem} numberOfLines={1} style={{ flex: 1 }}>
            {formatRentang(acara.start_date, acara.end_date)}
          </Teks>
        </View>
        <View style={styles.baris}>
          <Feather name="map-pin" size={12} color={warna.krem} />
          <Teks ukuran={12} warna={warna.krem} numberOfLines={1} style={{ flex: 1 }}>{acara.location_text}</Teks>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kartu: { backgroundColor: warna.cokelat, borderRadius: 16, padding: 14, gap: 10, overflow: 'hidden' },
  gelap: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(20,12,6,0.55)' },
  atas: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  label: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: warna.tan, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2,
  },
  tanggal: { backgroundColor: warna.krem, borderRadius: 10, width: 44, height: 46, alignItems: 'center', justifyContent: 'center' },
  baris: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});

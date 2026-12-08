// Kartu acara Sorotan di Beranda: kartu cokelat yang lebih menonjol dari kartu biasa.
// Label "SOROTAN · BERBAYAR" selalu tampil supaya pembaca tahu ini promosi berbayar.
import { Pressable, View, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Teks from './Teks';
import FotoAcara, { urlFotoAman } from './FotoAcara';
import { warna, m3 } from '../theme';
import { dariISO, BULAN_PENDEK, formatRentang } from '../utils/tanggal';

export default function KartuSorotan({ acara, onPress, lebar = 260 }) {
  const d = dariISO(acara.start_date);
  return (
    <Pressable onPress={onPress} disabled={!onPress}
      style={({ pressed }) => [styles.kartu, { width: lebar }, pressed && { opacity: 0.92 }]}>
      {/* Foto acara (opsional) sebagai latar, digelapkan supaya teks putih tetap terbaca */}
      <FotoAcara url={acara.image_url} style={StyleSheet.absoluteFill} label={`Foto ${acara.name}`} />
      {urlFotoAman(acara.image_url) && <View pointerEvents="none" style={styles.gelap} />}
      <View style={styles.atas}>
        <View style={styles.label}>
          <Feather name="star" size={10} color={m3.warna.onTertiaryContainer} />
          <Teks tebal="bold" ukuran={10} warna={m3.warna.onTertiaryContainer}>SOROTAN · BERBAYAR</Teks>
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
  kartu: { backgroundColor: m3.warna.primary, borderRadius: m3.bentuk.xl, padding: 18, gap: 12, overflow: 'hidden', ...m3.elevasi[2] },
  gelap: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(12,16,32,0.55)' },
  atas: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  label: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: m3.warna.tertiaryContainer, borderRadius: m3.bentuk.sm, paddingHorizontal: 8, paddingVertical: 3,
  },
  tanggal: { backgroundColor: m3.warna.primaryContainer, borderRadius: m3.bentuk.md, width: 46, height: 48, alignItems: 'center', justifyContent: 'center' },
  baris: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});

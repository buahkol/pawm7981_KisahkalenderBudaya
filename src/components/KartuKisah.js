// Kartu satu kisah: thumbnail, label jenis, judul, ringkasan, jumlah baca & simpan.
// bisaDikunjungi: ada tempat dari Katalog Tempat Jelajah Rute di dekat lokasi kisah
import { Pressable, View, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Teks from './Teks';
import Gambar from './Gambar';
import LabelJenis from './LabelJenis';
import { warna, m3 } from '../theme';

export default function KartuKisah({ kisah, bisaDikunjungi = false, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.kartu, pressed && { backgroundColor: m3.warna.surfaceContainerHigh }]}>
      <Gambar />
      <View style={styles.isi}>
        <LabelJenis jenis={kisah.type} />
        <Teks gaya="titleSmall" numberOfLines={2}>{kisah.title}</Teks>
        <Teks ukuran={12} warna={warna.redup} numberOfLines={2}>{kisah.summary}</Teks>
        <View style={styles.meta}>
          <Feather name="eye" size={13} color={warna.redup} />
          <Teks tebal="medium" ukuran={11} warna={warna.redup}>{kisah.read_count_7d ?? 0}</Teks>
          <View style={{ width: 8 }} />
          <Feather name="bookmark" size={13} color={warna.redup} />
          <Teks tebal="medium" ukuran={11} warna={warna.redup}>{kisah.save_count ?? 0}</Teks>
          {bisaDikunjungi && (
            <>
              <View style={{ width: 8 }} />
              <Feather name="map-pin" size={13} color={warna.hijau} />
              <Teks tebal="medium" ukuran={11} warna={warna.hijau}>Ada wisata terdekat</Teks>
            </>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kartu: {
    flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: m3.bentuk.lg,
    backgroundColor: m3.warna.surfaceContainerLow, borderWidth: 1, borderColor: m3.warna.outlineVariant,
  },
  isi: { flex: 1, gap: 4 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});

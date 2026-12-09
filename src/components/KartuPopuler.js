// Kartu foto lebar untuk carousel "Populer Minggu Ini" (pola "Breaking News" di Stitch):
// pil jenis biru di kiri atas, penulis • tanggal dan judul putih di bawah, di atas gradasi navy.
// Kisah tanpa foto (atau fotonya gagal dimuat): latar navy dengan ikon jenis besar di kanan atas.
// Ikon itu ada di lapisan paling bawah, jadi tertutup sendiri begitu foto berhasil dimuat.
import { Pressable, View, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Teks from './Teks';
import FotoAcara from './FotoAcara';
import { namaPenulis } from './BarisKisah';
import { warna, bayangan, JENIS_KISAH } from '../theme';
import { formatPendek } from '../utils/tanggal';

export default function KartuPopuler({ kisah, lebar, onPress }) {
  const jenis = JENIS_KISAH.find((j) => j.value === kisah.type);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={kisah.title}
      style={({ pressed }) => [styles.kartu, { width: lebar }, pressed && { opacity: 0.92 }]}>
      <View pointerEvents="none" style={styles.ikonLatar}>
        <Feather name={jenis?.ikon || 'book-open'} size={112} color="rgba(255,255,255,0.12)" />
      </View>
      <FotoAcara url={kisah.image_url} style={StyleSheet.absoluteFill} label={`Foto ${kisah.title}`} />
      <LinearGradient pointerEvents="none" colors={['rgba(22,42,69,0)', 'rgba(22,42,69,0.45)', warna.navy]}
        locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} />
      <View style={styles.pil}>
        <Teks tebal="semibold" ukuran={11} warna={warna.putih}>{jenis?.label || kisah.type}</Teks>
      </View>
      <View style={{ gap: 4 }}>
        <Teks tebal="medium" ukuran={11} warna="rgba(255,255,255,0.85)" numberOfLines={1}>
          {namaPenulis(kisah)}{kisah.published_at ? ` • ${formatPendek(kisah.published_at)}` : ''}
        </Teks>
        <Teks tebal="judul" ukuran={18} warna={warna.putih} numberOfLines={2} style={{ lineHeight: 23 }}>
          {kisah.title}
        </Teks>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kartu: {
    height: 208, borderRadius: 24, overflow: 'hidden', backgroundColor: warna.navy,
    padding: 14, justifyContent: 'space-between', ...bayangan.sedang,
  },
  ikonLatar: { position: 'absolute', top: 16, right: 16 },
  pil: {
    alignSelf: 'flex-start', backgroundColor: warna.primer, borderRadius: 999,
    paddingHorizontal: 12, paddingVertical: 4,
  },
});

// Satu kisah sebagai baris feed (pola "Recommendation" di Stitch): thumbnail persegi, jenis,
// judul, lalu penulis • tanggal. Tanpa latar kartu supaya daftar terasa ringan seperti feed berita.
import { Pressable, View, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Teks from './Teks';
import FotoKisah from './FotoKisah';
import { warna, JENIS_KISAH } from '../theme';
import { formatPendek } from '../utils/tanggal';

// Penulis tinggal di wilayah budaya yang sama dengan tempat kisahnya (kecamatan asal di profil saat
// kisah terbit). Ini pengakuan diri penulis, tidak diverifikasi, jadi tidak disebut "warga lokal".
export const LABEL_SETEMPAT = 'Penulis setempat';
export const KETERANGAN_SETEMPAT = 'Menurut profilnya, penulis tinggal di wilayah budaya tempat kisah ini berasal.';

export function namaPenulis(kisah) {
  // Kisah seed ditulis tim, namanya panjang ("... (disusun dari Wikipedia)"): cukup bagian depannya di feed
  return (kisah.author_display || 'Anonim').replace(/\s*\(.*\)\s*$/, '');
}

export default function BarisKisah({ kisah, bisaDikunjungi = false, onPress }) {
  const jenis = JENIS_KISAH.find((j) => j.value === kisah.type);
  const penulis = namaPenulis(kisah);
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => [styles.baris, pressed && { opacity: 0.7 }]}>
      <FotoKisah kisah={kisah} ukuran={96} />
      <View style={styles.isi}>
        <View style={styles.atas}>
          <Teks tebal="medium" ukuran={11} warna={jenis?.warna || warna.redup}>{jenis?.label || kisah.type}</Teks>
          {bisaDikunjungi && (
            <View style={styles.wisata}>
              <Feather name="map-pin" size={10} color={warna.hijau} />
              <Teks tebal="semibold" ukuran={10} warna={warna.hijau}>Wisata terdekat</Teks>
            </View>
          )}
        </View>
        <Teks tebal="judulSedang" ukuran={16} numberOfLines={2} style={{ lineHeight: 21 }}>{kisah.title}</Teks>
        <View style={styles.meta}>
          <View style={styles.avatar}>
            <Teks tebal="bold" ukuran={9} warna={warna.primer}>{penulis.charAt(0).toUpperCase()}</Teks>
          </View>
          <Teks ukuran={12} warna={warna.redup} numberOfLines={1} style={{ flexShrink: 1 }}>
            {penulis}{kisah.published_at ? ` • ${formatPendek(kisah.published_at)}` : ''}
          </Teks>
          {kisah.local_label ? <Teks tebal="semibold" ukuran={11} warna={warna.primer}>{LABEL_SETEMPAT}</Teks> : null}
          {/* Skor suara pembaca (naik - turun), hanya kalau sudah ada yang memberi suara */}
          {kisah.upvotes || kisah.downvotes ? (
            <View style={styles.skor}>
              <Feather name={kisah.score < 0 ? 'arrow-down' : 'arrow-up'} size={11}
                color={kisah.score < 0 ? warna.merah : warna.primer} />
              <Teks tebal="semibold" ukuran={11} warna={kisah.score < 0 ? warna.merah : warna.primer}>{kisah.score}</Teks>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  baris: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  isi: { flex: 1, gap: 6, minWidth: 0 },
  atas: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wisata: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: '#DCFCE7', borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1,
  },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  skor: { flexDirection: 'row', alignItems: 'center', gap: 1 },
  avatar: {
    width: 16, height: 16, borderRadius: 8, backgroundColor: warna.biruMuda,
    alignItems: 'center', justifyContent: 'center',
  },
});

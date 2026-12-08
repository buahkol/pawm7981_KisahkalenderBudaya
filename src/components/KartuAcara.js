// Kartu satu acara: kotak tanggal, nama, lokasi, indoor/outdoor + perkiraan pengunjung.
// Acara Sorotan (listing berbayar) selalu diberi label supaya pembaca tahu itu promosi.
import { Pressable, View, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Teks from './Teks';
import { warna, m3 } from '../theme';
import { dariISO, BULAN_PENDEK } from '../utils/tanggal';

export default function KartuAcara({ acara, onPress }) {
  // Acara yang berjalan lama (mis. pertunjukan harian setahun) lebih jujur ditampilkan dengan tanggal akhirnya
  const mulai = dariISO(acara.start_date);
  const selesai = dariISO(acara.end_date || acara.start_date);
  const panjang = (selesai - mulai) / 86400000 >= 28;
  const d = panjang ? selesai : mulai;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.kartu, pressed && { backgroundColor: m3.warna.surfaceContainerHigh }]}>
      <View style={styles.tanggal}>
        {panjang && <Teks tebal="semibold" ukuran={9} warna={warna.krem}>s.d.</Teks>}
        <Teks tebal="bold" ukuran={20} warna={warna.putih}>{String(d.getDate()).padStart(2, '0')}</Teks>
        <Teks tebal="semibold" ukuran={10} warna={warna.krem}>{BULAN_PENDEK[d.getMonth()]}</Teks>
      </View>
      <View style={styles.info}>
        {acara.featured && (
          <View style={styles.sorotan}>
            <Feather name="star" size={10} color={m3.warna.onTertiaryContainer} />
            <Teks tebal="bold" ukuran={10} warna={m3.warna.onTertiaryContainer}>SOROTAN · BERBAYAR</Teks>
          </View>
        )}
        <Teks tebal="bold" ukuran={15} numberOfLines={2}>{acara.name}</Teks>
        <View style={styles.baris}>
          <Feather name="map-pin" size={12} color={warna.redup} />
          <Teks ukuran={12} warna={warna.redup} numberOfLines={1} style={{ flex: 1 }}>{acara.location_text}</Teks>
        </View>
        <Teks tebal="medium" ukuran={11} warna={warna.redup}>
          {acara.setting === 'outdoor' ? 'Outdoor' : 'Indoor'} · ±{Number(acara.expected_attendance || 0).toLocaleString('id-ID')} pengunjung
        </Teks>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kartu: { flexDirection: 'row', gap: 14, padding: 12, borderRadius: m3.bentuk.lg,
    backgroundColor: m3.warna.surfaceContainerLow, borderWidth: 1, borderColor: m3.warna.outlineVariant },
  sorotan: {
    flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start',
    backgroundColor: m3.warna.tertiaryContainer, borderRadius: m3.bentuk.sm, paddingHorizontal: 8, paddingVertical: 2,
  },
  tanggal: {
    width: 56, height: 64, borderRadius: m3.bentuk.md, backgroundColor: m3.warna.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  info: { flex: 1, gap: 4 },
  baris: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});

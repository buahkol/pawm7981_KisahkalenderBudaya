// Kartu satu acara: kotak tanggal, nama, lokasi, indoor/outdoor + perkiraan pengunjung.
// Acara Sorotan (listing berbayar) selalu diberi label supaya pembaca tahu itu promosi.
// Status waktu dihitung dari tanggal hari ini: "Hari ini", "Berlangsung" (acara beberapa hari
// yang sudah mulai), atau "Selesai" (kartu dipudarkan).
import { Pressable, View, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Teks from './Teks';
import { LapisanKaca, KACA_TEPI } from './Kaca';
import { warna, m3 } from '../theme';
import { dariISO, keISO, BULAN_PENDEK } from '../utils/tanggal';

export default function KartuAcara({ acara, onPress }) {
  // Acara yang berjalan lama (mis. pertunjukan harian setahun) lebih jujur ditampilkan dengan tanggal akhirnya
  const mulai = dariISO(acara.start_date);
  const selesai = dariISO(acara.end_date || acara.start_date);
  const panjang = (selesai - mulai) / 86400000 >= 28;
  const hariIni = keISO(new Date());
  const akhir = acara.end_date || acara.start_date;
  const status = akhir < hariIni ? 'selesai'
    : acara.start_date > hariIni ? null
      : acara.start_date === akhir ? 'hariIni' : 'berlangsung';
  // Acara yang sedang berlangsung lebih berguna menunjukkan kapan ia berakhir
  const sampai = panjang || status === 'berlangsung';
  const d = sampai ? selesai : mulai;
  return (
    <Pressable onPress={onPress}
      style={({ pressed }) => [styles.kartu, status === 'selesai' && { opacity: 0.6 }, pressed && { opacity: 0.85 }]}>
      <LapisanKaca />
      <View style={styles.tanggal}>
        {sampai && <Teks tebal="semibold" ukuran={9} warna={warna.krem}>s.d.</Teks>}
        <Teks tebal="bold" ukuran={20} warna={warna.putih}>{String(d.getDate()).padStart(2, '0')}</Teks>
        <Teks tebal="semibold" ukuran={10} warna={warna.krem}>{BULAN_PENDEK[d.getMonth()]}</Teks>
      </View>
      <View style={styles.info}>
        {(acara.featured || status) && (
          <View style={styles.label}>
            {status === 'selesai' ? (
              <View style={[styles.lencana, { backgroundColor: m3.warna.surfaceContainerHigh }]}>
                <Teks tebal="bold" ukuran={10} warna={m3.warna.onSurfaceVariant}>SELESAI</Teks>
              </View>
            ) : status && (
              <View style={[styles.lencana, { backgroundColor: HIJAU_WADAH }]}>
                <View style={styles.titikHidup} />
                <Teks tebal="bold" ukuran={10} warna={warna.hijau}>
                  {status === 'hariIni' ? 'HARI INI' : `BERLANGSUNG · S.D. ${selesai.getDate()} ${BULAN_PENDEK[selesai.getMonth()].toUpperCase()}`}
                </Teks>
              </View>
            )}
            {acara.featured && (
              <View style={[styles.lencana, { backgroundColor: m3.warna.tertiaryContainer }]}>
                <Feather name="star" size={10} color={m3.warna.onTertiaryContainer} />
                <Teks tebal="bold" ukuran={10} warna={m3.warna.onTertiaryContainer}>SOROTAN · BERBAYAR</Teks>
              </View>
            )}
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

const HIJAU_WADAH = '#E8F7EC'; // wadah lembut untuk teks warna.hijau (kontras >= 4,5:1)

const styles = StyleSheet.create({
  kartu: { flexDirection: 'row', gap: 14, padding: 12, borderRadius: m3.bentuk.lg,
    overflow: 'hidden', borderWidth: 1, borderColor: KACA_TEPI },
  label: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  lencana: {
    flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start',
    borderRadius: m3.bentuk.sm, paddingHorizontal: 8, paddingVertical: 2,
  },
  titikHidup: { width: 6, height: 6, borderRadius: 3, backgroundColor: warna.hijau },
  tanggal: {
    width: 56, height: 64, borderRadius: m3.bentuk.md, backgroundColor: m3.warna.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  info: { flex: 1, gap: 4 },
  baris: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});

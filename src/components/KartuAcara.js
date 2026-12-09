// Kartu satu acara: kotak tanggal, nama, lokasi, indoor/outdoor + perkiraan pengunjung.
// Acara Sorotan (listing berbayar) selalu diberi label supaya pembaca tahu itu promosi.
// Status waktu dihitung dari tanggal hari ini: "Hari ini", "Berlangsung" (acara beberapa hari
// yang sudah mulai), atau "Selesai" (kartu dipudarkan).
import { Pressable, View, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Teks from './Teks';
import { warna } from '../theme';
import { dariISO, keISO, BULAN_PENDEK } from '../utils/tanggal';

// Hijau gelap di atas hijau muda: kontras 6,5:1 (warna.hijau terlalu terang untuk teks kecil)
const HIJAU_TEKS = '#166534';
const HIJAU_WADAH = '#DCFCE7';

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
      style={({ pressed }) => [styles.kartu, status === 'selesai' && { opacity: 0.6 }, pressed && { opacity: 0.8 }]}>
      <View style={styles.tanggal}>
        {sampai && <Teks tebal="semibold" ukuran={9} warna={warna.es}>s.d.</Teks>}
        <Teks tebal="bold" ukuran={20} warna={warna.putih}>{String(d.getDate()).padStart(2, '0')}</Teks>
        <Teks tebal="semibold" ukuran={10} warna={warna.es}>{BULAN_PENDEK[d.getMonth()]}</Teks>
      </View>
      <View style={styles.info}>
        {(acara.featured || status) && (
          <View style={styles.label}>
            {status === 'selesai' ? (
              <View style={[styles.lencana, { backgroundColor: '#E1E6EF' }]}>
                <Teks tebal="bold" ukuran={10} warna={warna.redup}>SELESAI</Teks>
              </View>
            ) : status && (
              <View style={[styles.lencana, { backgroundColor: HIJAU_WADAH }]}>
                <View style={styles.titikHidup} />
                <Teks tebal="bold" ukuran={10} warna={HIJAU_TEKS}>
                  {status === 'hariIni' ? 'HARI INI' : `BERLANGSUNG · S.D. ${selesai.getDate()} ${BULAN_PENDEK[selesai.getMonth()]}`}
                </Teks>
              </View>
            )}
            {acara.featured && (
              <View style={[styles.lencana, { backgroundColor: warna.aksen }]}>
                <Feather name="star" size={10} color={warna.putih} />
                <Teks tebal="bold" ukuran={10} warna={warna.putih}>SOROTAN · BERBAYAR</Teks>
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

const styles = StyleSheet.create({
  kartu: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: 14, backgroundColor: warna.es },
  label: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  lencana: {
    flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start',
    borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2,
  },
  titikHidup: { width: 6, height: 6, borderRadius: 3, backgroundColor: HIJAU_TEKS },
  tanggal: {
    width: 56, height: 60, borderRadius: 10, backgroundColor: warna.primer,
    alignItems: 'center', justifyContent: 'center',
  },
  info: { flex: 1, gap: 4 },
  baris: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});

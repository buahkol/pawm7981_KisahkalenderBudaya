// Lencana Euy Points: poin + nama tingkat kepercayaan penulis (Pendatang ... Sesepuh).
// kecil=true untuk baris penulis di Detail Kisah; versi besar untuk kartu di Profil.
import { View, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Teks from './Teks';
import { warna } from '../theme';
import { progresTingkat, warnaTingkat } from '../utils/euy';

export function LencanaEuy({ poin = 0, trust }) {
  const w = warnaTingkat(trust?.level);
  return (
    <View style={[styles.lencana, { borderColor: w }]}
      accessibilityLabel={`${poin} Euy Points, tingkat ${trust?.name || 'Pendatang'}`}>
      <Feather name="award" size={11} color={w} />
      <Teks tebal="semibold" ukuran={10} warna={w}>{trust?.name || 'Pendatang'} · {poin} EP</Teks>
    </View>
  );
}

// Kartu besar: angka poin, tingkat, progres ke tingkat berikutnya, dan rincian asal poin
export function KartuEuy({ data }) {
  const poin = data?.euy_points ?? 0;
  const trust = data?.trust;
  const w = warnaTingkat(trust?.level);
  const progres = progresTingkat(poin, trust);
  return (
    <View style={styles.kartu}>
      <View style={styles.barisKartu}>
        <View style={[styles.ikonKartu, { backgroundColor: w }]}>
          <Feather name="award" size={20} color={warna.putih} />
        </View>
        <View style={{ flex: 1 }}>
          <Teks tebal="extrabold" ukuran={22} warna={warna.gelap}>{poin} <Teks tebal="semibold" ukuran={13} warna={warna.redup}>Euy Points</Teks></Teks>
          <Teks tebal="semibold" ukuran={13} warna={w}>Tingkat {trust?.level ?? 1} · {trust?.name || 'Pendatang'}</Teks>
        </View>
      </View>
      <View style={styles.jalur} accessibilityLabel={`Progres tingkat ${Math.round(progres * 100)} persen`}>
        <View style={[styles.isiJalur, { width: `${Math.round(progres * 100)}%`, backgroundColor: w }]} />
      </View>
      <Teks ukuran={11} warna={warna.redup}>
        {trust?.next_at != null
          ? `${trust.next_at - poin} poin lagi menuju tingkat berikutnya`
          : 'Tingkat tertinggi tercapai'}
        {' · '}{data?.published_stories ?? 0} kisah terbit · ▲ {data?.upvotes_received ?? 0} ▼ {data?.downvotes_received ?? 0}
      </Teks>
    </View>
  );
}

const styles = StyleSheet.create({
  lencana: {
    flexDirection: 'row', alignItems: 'center', gap: 3, borderWidth: 1, borderRadius: 999,
    paddingHorizontal: 7, paddingVertical: 1,
  },
  kartu: { alignSelf: 'stretch', backgroundColor: warna.es, borderRadius: 16, padding: 14, gap: 10 },
  barisKartu: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ikonKartu: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  jalur: { height: 6, borderRadius: 3, backgroundColor: 'rgba(22,42,69,0.1)', overflow: 'hidden' },
  isiJalur: { height: 6, borderRadius: 3 },
});

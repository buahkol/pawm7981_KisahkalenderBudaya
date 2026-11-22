import { useCallback, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import TombolKembali from '../components/TombolKembali';
import { Memuat, PesanError, Kosong } from '../components/Status';
import ApiService from '../services/ApiService';
import { warna } from '../theme';

// Status kiriman sesuai alur: draft -> in_review -> published / rejected / needs_revision
const STATUS = {
  draft: ['Draf', warna.redup],
  in_review: ['Dicek kurator', warna.tan],
  published: ['Terbit', warna.hijau],
  rejected: ['Ditolak', warna.merah],
  needs_revision: ['Perlu revisi', warna.cokelat],
};

export default function KirimanSayaScreen() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);

  const ambil = useCallback(async () => {
    setError(null);
    try {
      setItems((await ApiService.getMySubmissions()).items);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useFocusEffect(useCallback(() => { ambil(); }, [ambil]));

  return (
    <Layar scroll>
      <TombolKembali label="Profil" />
      <Teks tebal="extrabold" ukuran={22}>Kiriman Saya</Teks>
      {error ? <PesanError pesan={error} onCobaLagi={ambil} />
        : !items ? <Memuat />
          : items.length === 0 ? <Kosong ikon="file-text" pesan="Belum ada kiriman. Yuk kirim kisah pertamamu!" />
            : items.map((s) => {
              const [label, w] = STATUS[s.status] || [s.status, warna.redup];
              return (
                <View key={s.id} style={styles.kartu}>
                  <Teks tebal="bold" ukuran={14}>{s.title}</Teks>
                  <View style={styles.baris}>
                    <View style={[styles.status, { backgroundColor: w }]}>
                      <Teks tebal="bold" ukuran={10} warna={warna.putih}>{label.toUpperCase()}</Teks>
                    </View>
                    <Teks ukuran={11} warna={warna.redup}>{ApiService.regionName(s.region_code)}</Teks>
                  </View>
                  {s.review?.reason ? <Teks ukuran={12} warna={warna.redup}>Catatan kurator: {s.review.reason}</Teks> : null}
                </View>
              );
            })}
    </Layar>
  );
}

const styles = StyleSheet.create({
  kartu: { backgroundColor: warna.krem, borderRadius: 14, padding: 14, gap: 6 },
  baris: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  status: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
});

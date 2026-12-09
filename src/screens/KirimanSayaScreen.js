import { useCallback, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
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
  in_review: ['Dicek kurator', warna.aksen],
  published: ['Terbit', warna.hijau],
  rejected: ['Ditolak', warna.merah],
  needs_revision: ['Perlu revisi', warna.primer],
};

// Kiriman berstatus ini bisa diubah lalu dikirim ulang ke kurator
const BISA_DIREVISI = new Set(['draft', 'needs_revision']);

export default function KirimanSayaScreen({ navigation }) {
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
              const bisaRevisi = BISA_DIREVISI.has(s.status);
              // Kiriman yang sudah terbit membuka kisahnya (layar kisah ada di tab Beranda, seperti Tersimpan)
              const bisaDibuka = s.status === 'published' && !!s.story_id;
              return (
                <Pressable key={s.id} disabled={!bisaRevisi && !bisaDibuka}
                  onPress={() => (bisaRevisi
                    ? navigation.navigate('RevisiKiriman', { kiriman: s })
                    : navigation.navigate('BerandaTab', { screen: 'DetailKisah', params: { id: s.story_id } }))}
                  style={({ pressed }) => [styles.kartu, pressed && { opacity: 0.8 }]}>
                  <Teks tebal="bold" ukuran={14}>{s.title}</Teks>
                  <View style={styles.baris}>
                    <View style={[styles.status, { backgroundColor: w }]}>
                      <Teks tebal="bold" ukuran={10} warna={warna.putih}>{label.toUpperCase()}</Teks>
                    </View>
                    <Teks ukuran={11} warna={warna.redup}>{ApiService.regionName(s.region_code)}</Teks>
                  </View>
                  {s.review?.reason ? <Teks ukuran={12} warna={warna.redup}>Catatan kurator: {s.review.reason}</Teks> : null}
                  {/* Saran AI untuk penulis (US-02): ringkasan dan hal yang perlu dicek.
                      Kandidat duplikat dan perbandingan ejaan hanya untuk kurator. */}
                  {s.status !== 'published' && (s.ai_assist?.summary || s.ai_assist?.flags?.length > 0) ? (
                    <View style={styles.saranAi}>
                      <View style={styles.baris}>
                        <Feather name="cpu" size={12} color={warna.primer} />
                        <Teks tebal="semibold" ukuran={11} warna={warna.primer}>SARAN AI (BUKAN KEPUTUSAN)</Teks>
                      </View>
                      {s.ai_assist.summary ? <Teks ukuran={12}>Ringkasan: {s.ai_assist.summary}</Teks> : null}
                      {s.ai_assist.flags?.length > 0 ? (
                        <Teks tebal="semibold" ukuran={12} warna={warna.merah}>Perlu dicek: {s.ai_assist.flags.join(', ')}</Teks>
                      ) : null}
                    </View>
                  ) : s.status === 'in_review' && ['queued', 'running'].includes(s.ai_status) ? (
                    <Teks ukuran={12} warna={warna.redup}>AI sedang menyiapkan saran untuk kurator.</Teks>
                  ) : null}
                  {(bisaRevisi || bisaDibuka) && (
                    <View style={styles.aksi}>
                      <Teks tebal="semibold" ukuran={12} warna={warna.primer}>
                        {bisaRevisi ? 'Revisi dan kirim ulang' : 'Buka kisah'}
                      </Teks>
                      <Feather name="chevron-right" size={16} color={warna.primer} />
                    </View>
                  )}
                </Pressable>
              );
            })}
    </Layar>
  );
}

const styles = StyleSheet.create({
  kartu: { backgroundColor: warna.es, borderRadius: 14, padding: 14, gap: 6 },
  baris: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  status: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  saranAi: { backgroundColor: warna.putih, borderRadius: 10, padding: 10, gap: 4 },
  aksi: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', gap: 2 },
});

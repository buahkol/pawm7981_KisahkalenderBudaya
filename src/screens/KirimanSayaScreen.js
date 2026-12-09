import { useCallback, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import TombolKembali from '../components/TombolKembali';
import { Memuat, PesanError, Kosong } from '../components/Status';
import ApiService from '../services/ApiService';
import { warna, m3 } from '../theme';

// Status kiriman sesuai alur: draft -> in_review -> published / rejected / needs_revision
const STATUS = {
  draft: ['Draf', warna.redup],
  in_review: ['Dicek kurator', warna.tan],
  published: ['Terbit', warna.hijau],
  rejected: ['Ditolak', warna.merah],
  needs_revision: ['Perlu revisi', warna.cokelat],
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
      <Teks gaya="headlineSmall">Kiriman Saya</Teks>
      {error ? <PesanError pesan={error} onCobaLagi={ambil} />
        : !items ? <Memuat />
          : items.length === 0 ? <Kosong ikon="file-text" pesan="Belum ada kiriman. Yuk kirim kisah pertamamu!" />
            : items.map((s) => {
              const [label, w] = STATUS[s.status] || [s.status, warna.redup];
              const bisaRevisi = BISA_DIREVISI.has(s.status);
              return (
                <Pressable key={s.id} disabled={!bisaRevisi}
                  onPress={() => navigation.navigate('RevisiKiriman', { kiriman: s })}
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
                        <Feather name="cpu" size={12} color={m3.warna.onSurfaceVariant} />
                        <Teks gaya="labelMedium" warna={m3.warna.onSurfaceVariant}>SARAN AI (BUKAN KEPUTUSAN)</Teks>
                      </View>
                      {s.ai_assist.summary ? <Teks ukuran={12}>Ringkasan: {s.ai_assist.summary}</Teks> : null}
                      {s.ai_assist.flags?.length > 0 ? (
                        <Teks tebal="semibold" ukuran={12} warna={warna.merah}>Perlu dicek: {s.ai_assist.flags.join(', ')}</Teks>
                      ) : null}
                    </View>
                  ) : s.status === 'in_review' && ['queued', 'running'].includes(s.ai_status) ? (
                    <Teks ukuran={12} warna={warna.redup}>AI sedang menyiapkan saran untuk kurator.</Teks>
                  ) : null}
                  {bisaRevisi && (
                    <View style={styles.aksi}>
                      <Teks tebal="semibold" ukuran={12} warna={warna.cokelat}>Revisi dan kirim ulang</Teks>
                      <Feather name="chevron-right" size={16} color={warna.cokelat} />
                    </View>
                  )}
                </Pressable>
              );
            })}
    </Layar>
  );
}

const styles = StyleSheet.create({
  kartu: { backgroundColor: m3.warna.surfaceContainerLow, borderWidth: 1, borderColor: m3.warna.outlineVariant, borderRadius: m3.bentuk.lg, padding: 14, gap: 6 },
  baris: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  status: { borderRadius: m3.bentuk.sm, paddingHorizontal: 8, paddingVertical: 3 },
  saranAi: { backgroundColor: m3.warna.surfaceContainerLowest, borderRadius: m3.bentuk.md, padding: 10, gap: 4 },
  aksi: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', gap: 2 },
});

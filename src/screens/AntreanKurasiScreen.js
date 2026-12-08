// Antrean kurasi (khusus kurator): daftar kisah kiriman warga yang menunggu keputusan.
// Alur DDD: kirim -> saran AI -> KURATOR -> terbit. Layar ini adalah langkah kurator.
import { useCallback, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import LabelJenis from '../components/LabelJenis';
import TombolKembali from '../components/TombolKembali';
import { Memuat, PesanError, Kosong } from '../components/Status';
import ApiService from '../services/ApiService';
import { warna, m3 } from '../theme';
import { formatPanjang } from '../utils/tanggal';

// Status bantuan AI untuk tiap kiriman
export const STATUS_AI = {
  queued: ['AI menunggu', warna.redup],
  running: ['AI memproses', warna.tan],
  done: ['Saran AI siap', warna.hijau],
  failed: ['AI gagal', warna.merah],
};

export default function AntreanKurasiScreen({ navigation }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [percobaan, setPercobaan] = useState(0);

  // Dimuat ulang setiap layar dibuka lagi, supaya kiriman yang sudah diputuskan hilang dari daftar
  useFocusEffect(useCallback(() => {
    let aktif = true;
    void percobaan; // tombol "Coba lagi" menaikkan angka ini supaya data dimuat ulang
    ApiService.getReviewQueue()
      .then((hasil) => { if (aktif) { setItems(hasil.items); setError(null); } })
      .catch((err) => { if (aktif) setError(err.message); });
    return () => { aktif = false; };
  }, [percobaan]));

  const cobaLagi = () => { setError(null); setItems(null); setPercobaan((n) => n + 1); };

  return (
    <Layar scroll>
      <TombolKembali label="Profil" />
      <Teks gaya="headlineSmall">Antrean Kurasi</Teks>
      <Teks ukuran={13} warna={warna.redup}>Kisah kiriman warga yang menunggu keputusanmu</Teks>

      {error ? <PesanError pesan={error} onCobaLagi={cobaLagi} />
        : !items ? <Memuat />
          : items.length === 0 ? <Kosong ikon="check-circle" pesan="Antrean kosong. Semua kiriman sudah diputuskan." />
            : items.map((s) => {
              const [labelAi, warnaAi] = STATUS_AI[s.ai_status] || [s.ai_status, warna.redup];
              const adaDuplikat = s.ai_assist?.duplicate_candidates?.length > 0;
              return (
                <Pressable key={s.id} onPress={() => navigation.navigate('TinjauKiriman', { id: s.id, penulis: s.author_name })}
                  style={({ pressed }) => [styles.kartu, pressed && { opacity: 0.8 }]}>
                  <View style={styles.baris}>
                    <LabelJenis jenis={s.type} />
                    <View style={[styles.lencana, { borderColor: warnaAi }]}>
                      <Teks tebal="bold" ukuran={10} warna={warnaAi}>{labelAi}</Teks>
                    </View>
                    {adaDuplikat && (
                      <View style={[styles.lencana, { borderColor: warna.merah }]}>
                        <Teks tebal="bold" ukuran={10} warna={warna.merah}>Mirip kisah lain</Teks>
                      </View>
                    )}
                  </View>
                  <Teks gaya="titleMedium">{s.title}</Teks>
                  <Teks ukuran={12} warna={warna.redup}>
                    {s.author_name || 'Warga'} · {ApiService.regionName(s.region_code)}
                    {s.submitted_at ? ` · ${formatPanjang(s.submitted_at)}` : ''}
                  </Teks>
                  <View style={styles.aksi}>
                    <Teks tebal="semibold" ukuran={12} warna={warna.cokelat}>Tinjau</Teks>
                    <Feather name="chevron-right" size={16} color={warna.cokelat} />
                  </View>
                </Pressable>
              );
            })}
    </Layar>
  );
}

const styles = StyleSheet.create({
  kartu: { backgroundColor: m3.warna.surfaceContainerLow, borderWidth: 1, borderColor: m3.warna.outlineVariant, borderRadius: m3.bentuk.lg, padding: 14, gap: 6 },
  baris: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  lencana: { borderWidth: 1, borderRadius: m3.bentuk.sm, paddingHorizontal: 6, paddingVertical: 2 },
  aksi: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', gap: 2 },
});

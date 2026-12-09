// Antrean acara (khusus kurator): acara ajuan pengguna yang menunggu keputusan.
// Kurator memeriksa tanggal, lokasi, dan menetapkan perkiraan pengunjung
// (angka ini dipakai SIGAP), lalu menyetujui atau menolak dengan alasan.
import { useCallback, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import Input from '../components/Input';
import Tombol from '../components/Tombol';
import TombolKembali from '../components/TombolKembali';
import { Memuat, PesanError, Kosong } from '../components/Status';
import ApiService from '../services/ApiService';
import { warna } from '../theme';
import { formatRentang } from '../utils/tanggal';

function KartuTinjau({ acara, onSelesai, onBuka }) {
  const [pengunjung, setPengunjung] = useState(String(acara.expected_attendance ?? 0));
  const [alasan, setAlasan] = useState('');
  const [error, setError] = useState(null);
  const [proses, setProses] = useState(null); // 'published' | 'rejected' | null

  async function putuskan(decision) {
    if (decision === 'published' && !/^\d+$/.test(pengunjung.trim())) {
      setError('Perkiraan pengunjung harus angka');
      return;
    }
    if (decision === 'rejected' && !alasan.trim()) {
      setError('Tulis alasan penolakan untuk penyelenggara');
      return;
    }
    setError(null);
    setProses(decision);
    try {
      await ApiService.decideEvent(acara.id, {
        decision,
        reason: alasan.trim() || null,
        expected_attendance: decision === 'published' ? Number(pengunjung) : null,
      });
      onSelesai(acara.id);
    } catch (err) {
      setError(err.message);
      setProses(null);
    }
  }

  return (
    <View style={styles.kartu}>
      <Teks tebal="bold" ukuran={15}>{acara.name}</Teks>
      <Teks ukuran={12} warna={warna.redup}>
        {formatRentang(acara.start_date, acara.end_date)} · {acara.location_text}
        {' · '}{ApiService.regionName(acara.region_code)} · {acara.setting === 'outdoor' ? 'Outdoor' : 'Indoor'}
      </Teks>
      {acara.description ? <Teks ukuran={13} numberOfLines={4}>{acara.description}</Teks> : null}
      {acara.featured_paused_since ? (
        <Teks tebal="semibold" ukuran={12} warna={warna.aksen}>
          Perubahan dari acara bersorotan. Sorotannya dijeda selama ditinjau. Kalau disetujui, sisa harinya
          dilanjutkan mulai hari ini; kalau ditolak, Sorotan berhenti sampai acaranya diajukan ulang dan disetujui.
        </Teks>
      ) : null}
      <Tombol label="Lihat detail" ikon="eye" sekunder onPress={onBuka} />
      <Input label="Perkiraan pengunjung (dipakai SIGAP)" ikon="users" value={pengunjung}
        onChangeText={setPengunjung} keyboardType="number-pad" />
      <Input label="Alasan (wajib jika ditolak)" placeholder="Contoh: tanggal belum pasti" value={alasan}
        onChangeText={setAlasan} maxLength={1000} />
      {error ? <Teks tebal="medium" ukuran={12} warna={warna.merah}>{error}</Teks> : null}
      <View style={styles.duaTombol}>
        <View style={{ flex: 1 }}>
          <Tombol label="Tolak" ikon="x" sekunder loading={proses === 'rejected'} disabled={!!proses}
            onPress={() => putuskan('rejected')} />
        </View>
        <View style={{ flex: 1 }}>
          <Tombol label="Setujui" ikon="check" loading={proses === 'published'} disabled={!!proses}
            onPress={() => putuskan('published')} />
        </View>
      </View>
    </View>
  );
}

export default function AntreanAcaraScreen({ navigation }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [percobaan, setPercobaan] = useState(0);

  useFocusEffect(useCallback(() => {
    let aktif = true;
    void percobaan; // tombol "Coba lagi" menaikkan angka ini supaya data dimuat ulang
    ApiService.getEventQueue()
      .then((hasil) => { if (aktif) { setItems(hasil.items); setError(null); } })
      .catch((err) => { if (aktif) setError(err.message); });
    return () => { aktif = false; };
  }, [percobaan]));

  const cobaLagi = () => { setError(null); setItems(null); setPercobaan((n) => n + 1); };
  const hilangkan = (id) => setItems((lama) => lama.filter((a) => a.id !== id));

  return (
    <Layar scroll>
      <TombolKembali label="Profil" />
      <Teks tebal="extrabold" ukuran={22}>Antrean Acara</Teks>
      <Teks ukuran={13} warna={warna.redup}>Acara ajuan penyelenggara yang menunggu keputusanmu</Teks>

      {error ? <PesanError pesan={error} onCobaLagi={cobaLagi} />
        : !items ? <Memuat />
          : items.length === 0 ? <Kosong ikon="check-circle" pesan="Antrean kosong. Semua acara sudah diputuskan." />
            : items.map((a) => (
              <KartuTinjau key={a.id} acara={a} onSelesai={hilangkan}
                onBuka={() => navigation.navigate('DetailAcara', { id: a.id })} />
            ))}
    </Layar>
  );
}

const styles = StyleSheet.create({
  kartu: { backgroundColor: warna.es, borderRadius: 14, padding: 14, gap: 10 },
  duaTombol: { flexDirection: 'row', gap: 10 },
});

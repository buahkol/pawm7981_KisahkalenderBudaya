// Antrean acara (khusus kurator): acara baru dan perubahan acara terbit yang menunggu keputusan.
// Kurator memeriksa tanggal, lokasi, dan menetapkan perkiraan pengunjung
// (angka ini dipakai SIGAP), lalu menyetujui atau menolak dengan alasan.
// Urutan dari backend: Sorotan berjalan dulu, lalu acara dalam 14 hari, lalu yang paling lama menunggu.
// Perubahan acara terbit ditampilkan sebagai daftar "lama -> baru"; selama ditinjau acaranya tetap tampil.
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
import { labelUrgensi, daftarPerubahan } from '../utils/antreanAcara';

const WARNA_LABEL = { sorotan: warna.amber, mendesak: warna.merah, biasa: warna.redup };

function LabelUrgensi({ acara }) {
  return (
    <View style={styles.label}>
      {labelUrgensi(acara).map((l) => (
        <View key={l.teks} style={[styles.pil, { borderColor: WARNA_LABEL[l.jenis] }]}>
          <Teks tebal="semibold" ukuran={10} warna={l.jenis === 'biasa' ? warna.redup : warna.gelap}>{l.teks}</Teks>
        </View>
      ))}
    </View>
  );
}

function DaftarPerubahan({ acara }) {
  const daftar = daftarPerubahan(acara, ApiService.regionName);
  return (
    <View style={styles.perubahan}>
      <Teks tebal="semibold" ukuran={12}>Yang diubah penyelenggara (acara tetap tampil dengan data lama):</Teks>
      {daftar.map((p) => (
        <View key={p.kolom} style={{ gap: 2 }}>
          <Teks tebal="semibold" ukuran={11} warna={warna.redup}>{p.label}</Teks>
          <Teks ukuran={12} warna={warna.redup} numberOfLines={3} style={styles.lama}>{p.lama}</Teks>
          <Teks ukuran={12} numberOfLines={4}>→ {p.baru}</Teks>
        </View>
      ))}
    </View>
  );
}

function KartuTinjau({ acara, onSelesai, onBuka }) {
  const ubahan = acara.review_kind === 'edit';
  const [pengunjung, setPengunjung] = useState(
    String(acara.pending_changes?.expected_attendance ?? acara.expected_attendance ?? 0));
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
      <LabelUrgensi acara={acara} />
      <Teks tebal="bold" ukuran={15}>{acara.name}</Teks>
      <Teks ukuran={12} warna={warna.redup}>
        {formatRentang(acara.start_date, acara.end_date)} · {acara.location_text}
        {' · '}{ApiService.regionName(acara.region_code)} · {acara.setting === 'outdoor' ? 'Outdoor' : 'Indoor'}
      </Teks>
      {ubahan ? <DaftarPerubahan acara={acara} />
        : acara.description ? <Teks ukuran={13} numberOfLines={4}>{acara.description}</Teks> : null}
      {acara.featured_paused_since ? (
        <Teks tebal="semibold" ukuran={12} warna={warna.aksen}>
          Perubahan dari acara bersorotan. Sorotannya dijeda selama ditinjau. Kalau disetujui, sisa harinya
          dilanjutkan mulai hari ini; kalau ditolak, Sorotan berhenti sampai acaranya diajukan ulang dan disetujui.
        </Teks>
      ) : null}
      <Tombol label="Lihat detail" ikon="eye" sekunder onPress={onBuka} />
      <Input label="Perkiraan pengunjung (dipakai SIGAP)" ikon="users" value={pengunjung}
        onChangeText={setPengunjung} keyboardType="number-pad" />
      <Input label={ubahan ? 'Alasan (wajib jika perubahan ditolak)' : 'Alasan (wajib jika ditolak)'}
        placeholder="Contoh: tanggal belum pasti" value={alasan}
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
      <Teks ukuran={13} warna={warna.redup}>
        Acara baru dan perubahan dari penyelenggara. Yang paling mendesak di atas: Sorotan berjalan, lalu
        acara yang berlangsung dalam 14 hari, lalu yang paling lama menunggu.
      </Teks>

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
  label: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pil: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  perubahan: { gap: 8, borderLeftWidth: 3, borderLeftColor: warna.aksen, paddingLeft: 10 },
  lama: { textDecorationLine: 'line-through' },
});

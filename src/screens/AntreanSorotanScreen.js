// Verifikasi Sorotan (khusus kurator): pesanan yang penyelenggaranya sudah menyatakan transfer.
// Kurator mencocokkan nominal (dengan kode unik 3 digit) dan nama pengirim di mutasi rekening,
// lalu menyetujui (Sorotan aktif) atau menolak dengan alasan yang dibaca penyelenggara.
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
import { warna, m3 } from '../theme';
import { konfirmasi } from '../utils/konfirmasi';
import { formatWaktu } from '../utils/tanggal';
import { formatRupiah } from '../utils/uang';

function Baris({ label, nilai, tebal = false }) {
  return (
    <View style={styles.baris}>
      <Teks ukuran={12} warna={warna.redup}>{label}</Teks>
      <Teks tebal={tebal ? 'extrabold' : 'semibold'} ukuran={tebal ? 16 : 13} style={{ flexShrink: 1, textAlign: 'right' }}>
        {nilai}
      </Teks>
    </View>
  );
}

function KartuVerifikasi({ order, onSelesai, onBuka }) {
  const [alasan, setAlasan] = useState('');
  const [error, setError] = useState(null);
  const [proses, setProses] = useState(null);

  async function kirim(decision) {
    setError(null);
    setProses(decision);
    try {
      await ApiService.putuskanSorotan(order.id, { decision, reason: alasan.trim() || null });
      onSelesai(order.id);
    } catch (err) {
      setError(err.message);
      setProses(null);
    }
  }

  function setujui() {
    konfirmasi('Dana sudah masuk?', `Pastikan ${formatRupiah(order.amount)} dari ${order.sender_name} sudah ada di mutasi rekening.`,
      'Ya, aktifkan', () => kirim('approved'));
  }

  function tolak() {
    if (!alasan.trim()) { setError('Tulis alasan penolakan untuk penyelenggara'); return; }
    kirim('rejected');
  }

  return (
    <View style={styles.kartu}>
      <Teks gaya="titleMedium">{order.event_name}</Teks>
      <Teks ukuran={12} warna={warna.redup}>
        Dipesan {order.user_display}{order.user_email ? ` (${order.user_email})` : ''}
      </Teks>
      {order.event_status && order.event_status !== 'published' && (
        <Teks tebal="semibold" ukuran={12} warna={warna.merah}>
          Acara sedang dicek ulang setelah diubah penyelenggara. Setujui acaranya dulu di Antrean Acara.
        </Teks>
      )}
      <View style={styles.garis} />
      <Baris label="Nominal yang harus masuk" nilai={formatRupiah(order.amount)} tebal />
      <Baris label="Kode unik" nilai={String(order.unique_code).padStart(3, '0')} />
      <Baris label="Nama pengirim" nilai={order.sender_name} />
      <Baris label="Durasi" nilai={`${order.weeks} minggu`} />
      {order.paid_at ? <Baris label="Dikonfirmasi" nilai={formatWaktu(order.paid_at)} /> : null}
      {order.transfer_note ? <Teks ukuran={12}>Catatan: {order.transfer_note}</Teks> : null}
      <Tombol label="Lihat acara" ikon="eye" sekunder onPress={onBuka} />
      <Input label="Alasan (wajib jika ditolak)" placeholder="Contoh: dana belum masuk ke rekening" value={alasan}
        onChangeText={setAlasan} maxLength={500} />
      {error ? <Teks tebal="medium" ukuran={12} warna={warna.merah}>{error}</Teks> : null}
      <View style={styles.duaTombol}>
        <View style={{ flex: 1 }}>
          <Tombol label="Tolak" ikon="x" sekunder loading={proses === 'rejected'} disabled={!!proses} onPress={tolak} />
        </View>
        <View style={{ flex: 1 }}>
          <Tombol label="Aktifkan" ikon="star" loading={proses === 'approved'} disabled={!!proses} onPress={setujui} />
        </View>
      </View>
    </View>
  );
}

export default function AntreanSorotanScreen({ navigation }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [percobaan, setPercobaan] = useState(0);

  useFocusEffect(useCallback(() => {
    let aktif = true;
    void percobaan;
    ApiService.getAntreanSorotan()
      .then((hasil) => { if (aktif) { setItems(hasil.items); setError(null); } })
      .catch((err) => { if (aktif) setError(err.message); });
    return () => { aktif = false; };
  }, [percobaan]));

  const cobaLagi = () => { setError(null); setItems(null); setPercobaan((n) => n + 1); };
  const hilangkan = (id) => setItems((lama) => lama.filter((o) => o.id !== id));

  return (
    <Layar scroll>
      <TombolKembali label="Profil" />
      <Teks gaya="headlineSmall">Verifikasi Sorotan</Teks>
      <Teks ukuran={13} warna={warna.redup}>Cocokkan nominal dan nama pengirim dengan mutasi rekening</Teks>

      {error ? <PesanError pesan={error} onCobaLagi={cobaLagi} />
        : !items ? <Memuat />
          : items.length === 0 ? <Kosong ikon="check-circle" pesan="Tidak ada pembayaran yang menunggu verifikasi." />
            : items.map((o) => (
              <KartuVerifikasi key={o.id} order={o} onSelesai={hilangkan}
                onBuka={() => navigation.navigate('DetailAcara', { id: o.event_id })} />
            ))}
    </Layar>
  );
}

const styles = StyleSheet.create({
  kartu: { backgroundColor: m3.warna.surfaceContainerLow, borderWidth: 1, borderColor: m3.warna.outlineVariant, borderRadius: m3.bentuk.lg, padding: 14, gap: 8 },
  garis: { height: 1, backgroundColor: m3.warna.outlineVariant },
  baris: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  duaTombol: { flexDirection: 'row', gap: 10 },
});

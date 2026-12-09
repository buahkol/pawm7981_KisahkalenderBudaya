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
import { warna } from '../theme';
import { konfirmasi } from '../utils/konfirmasi';
import { formatWaktu, formatPanjang } from '../utils/tanggal';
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

// Pesanan yang acaranya tidak sedang tampil tidak bisa diaktifkan; backend menolaknya dengan 409
const ACARA_TERTAHAN = {
  in_review: 'Acara sedang dicek ulang setelah diubah penyelenggara. Setujui acaranya dulu di Antrean Acara.',
  rejected: 'Perubahan acara ditolak, jadi Sorotan belum bisa diaktifkan. Tunggu acaranya diajukan ulang dan '
    + 'disetujui, atau tolak pesanan ini dan kembalikan dananya.',
  deleted: 'Acara sudah dihapus. Tolak pesanan ini dan kembalikan dananya.',
};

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

  const tertahan = ACARA_TERTAHAN[order.event_status] || null;
  const lewatAkhir = !!order.event_end && !!order.featured_until_if_approved
    && order.featured_until_if_approved > order.event_end;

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
      <Teks tebal="bold" ukuran={15}>{order.event_name}</Teks>
      <Teks ukuran={12} warna={warna.redup}>
        Dipesan {order.user_display}{order.user_email ? ` (${order.user_email})` : ''}
      </Teks>
      {tertahan ? <Teks tebal="semibold" ukuran={12} warna={warna.merah}>{tertahan}</Teks> : null}
      <View style={styles.garis} />
      <Baris label="Nominal yang harus masuk" nilai={formatRupiah(order.amount)} tebal />
      <Baris label="Kode unik" nilai={String(order.unique_code).padStart(3, '0')} />
      <Baris label="Nama pengirim" nilai={order.sender_name} />
      <Baris label="Durasi" nilai={`${order.weeks} minggu`} />
      {order.paid_at ? <Baris label="Dikonfirmasi" nilai={formatWaktu(order.paid_at)} /> : null}
      {order.transfer_note ? <Teks ukuran={12}>Catatan: {order.transfer_note}</Teks> : null}
      {/* Masa tayang dihitung sejak diverifikasi, jadi verifikasi yang terlambat bisa melewati akhir acara */}
      {!tertahan && order.featured_until_if_approved ? (
        <Teks ukuran={12} tebal={lewatAkhir ? 'semibold' : 'regular'} warna={lewatAkhir ? warna.merah : warna.redup}>
          Kalau diaktifkan sekarang, tayang sampai {formatPanjang(order.featured_until_if_approved)}
          {order.event_end ? `; acara selesai ${formatPanjang(order.event_end)}` : ''}.
          {lewatAkhir ? ' Sebagian masa tayang jatuh setelah acara selesai.' : ''}
        </Teks>
      ) : null}
      {order.event_status !== 'deleted' && <Tombol label="Lihat acara" ikon="eye" sekunder onPress={onBuka} />}
      <Input label="Alasan (wajib jika ditolak)" placeholder="Contoh: dana belum masuk ke rekening" value={alasan}
        onChangeText={setAlasan} maxLength={500} />
      {error ? <Teks tebal="medium" ukuran={12} warna={warna.merah}>{error}</Teks> : null}
      <View style={styles.duaTombol}>
        <View style={{ flex: 1 }}>
          <Tombol label="Tolak" ikon="x" sekunder loading={proses === 'rejected'} disabled={!!proses} onPress={tolak} />
        </View>
        <View style={{ flex: 1 }}>
          <Tombol label="Aktifkan" ikon="star" loading={proses === 'approved'} disabled={!!proses || !!tertahan}
            onPress={setujui} />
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
      <Teks tebal="extrabold" ukuran={22}>Verifikasi Sorotan</Teks>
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
  kartu: { backgroundColor: warna.es, borderRadius: 14, padding: 14, gap: 8 },
  garis: { height: 1, backgroundColor: warna.garis },
  baris: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  duaTombol: { flexDirection: 'row', gap: 10 },
});

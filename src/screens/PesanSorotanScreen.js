// Pesan Sorotan: penyelenggara memasang acaranya di bagian Sorotan Beranda (listing berbayar).
// Alurnya 3 langkah, mengikuti backend (MVP transfer manual, tanpa payment gateway):
//   1. Pilih durasi -> pesanan dibuat, server memberi nominal + kode unik 3 digit
//   2. Transfer tepat sesuai nominal, lalu tekan "Saya sudah transfer"
//   3. Kurator mencocokkan mutasi rekening dan mengaktifkan Sorotan
// route.params: { id } (id acara)
import { useCallback, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import Input from '../components/Input';
import Tombol from '../components/Tombol';
import Chip from '../components/Chip';
import TombolKembali from '../components/TombolKembali';
import KartuSorotan from '../components/KartuSorotan';
import { Memuat, PesanError } from '../components/Status';
import ApiService from '../services/ApiService';
import { warna } from '../theme';
import { konfirmasi } from '../utils/konfirmasi';
import { formatPanjang, formatWaktu, keISO, tambahHari, dariISO, kemunculanBerikutnya } from '../utils/tanggal';
import { teksSorotanDijeda } from '../utils/sorotan';
import { formatRupiah } from '../utils/uang';

const LANGKAH = ['Pilih durasi', 'Transfer', 'Verifikasi'];

const STATUS_RIWAYAT = {
  approved: ['Disetujui', warna.hijau],
  rejected: ['Ditolak', warna.merah],
  cancelled: ['Dibatalkan', warna.redup],
  expired: ['Kedaluwarsa', warna.redup],
};

function Langkah({ aktif }) {
  return (
    <View style={styles.langkah}>
      {LANGKAH.map((l, i) => {
        const selesai = i < aktif;
        const ini = i === aktif;
        return (
          <View key={l} style={styles.langkahItem}>
            <View style={[styles.bulatan, (selesai || ini) && { backgroundColor: warna.primer }]}>
              {selesai ? <Feather name="check" size={12} color={warna.putih} />
                : <Teks tebal="bold" ukuran={11} warna={ini ? warna.putih : warna.redup}>{i + 1}</Teks>}
            </View>
            <Teks tebal={ini ? 'bold' : 'medium'} ukuran={11} warna={ini ? warna.gelap : warna.redup}>{l}</Teks>
          </View>
        );
      })}
    </View>
  );
}

function Baris({ label, nilai, tebal = false }) {
  return (
    <View style={styles.baris}>
      <Teks ukuran={13} warna={warna.redup}>{label}</Teks>
      <Teks tebal={tebal ? 'extrabold' : 'semibold'} ukuran={tebal ? 15 : 13}>{nilai}</Teks>
    </View>
  );
}

// Baris yang bisa disalin (nomor rekening, nominal transfer)
function Salin({ label, nilai, teksSalin, besar = false }) {
  const [tersalin, setTersalin] = useState(false);
  async function salin() {
    await Clipboard.setStringAsync(String(teksSalin ?? nilai));
    setTersalin(true);
    setTimeout(() => setTersalin(false), 1500);
  }
  return (
    <View style={styles.salin}>
      <View style={{ flex: 1, gap: 2 }}>
        <Teks ukuran={11} warna={warna.redup}>{label}</Teks>
        <Teks tebal="extrabold" ukuran={besar ? 22 : 15} selectable>{nilai}</Teks>
      </View>
      <Pressable onPress={salin} hitSlop={8} style={styles.tombolSalin}>
        <Feather name={tersalin ? 'check' : 'copy'} size={13} color={warna.primer} />
        <Teks tebal="semibold" ukuran={12} warna={warna.primer}>{tersalin ? 'Tersalin' : 'Salin'}</Teks>
      </Pressable>
    </View>
  );
}

export default function PesanSorotanScreen({ route }) {
  const { id } = route.params;
  const [data, setData] = useState(null); // { acara, info, status }
  const [error, setError] = useState(null);
  const [percobaan, setPercobaan] = useState(0);
  const [minggu, setMinggu] = useState(1);
  const [pengirim, setPengirim] = useState('');
  const [catatan, setCatatan] = useState('');
  const [salahForm, setSalahForm] = useState(null);
  const [proses, setProses] = useState(null); // 'pesan' | 'bayar' | 'batal'

  useFocusEffect(useCallback(() => {
    let aktif = true;
    void percobaan;
    Promise.all([ApiService.getEvent(id), ApiService.getSorotanInfo(), ApiService.getSorotanAcara(id)])
      // Pratinjau memakai kemunculan berikutnya, supaya acara tahunan tidak tampil dengan tanggal tahun dasarnya
      .then(([a, info, status]) => {
        if (aktif) { setData({ acara: { ...a, ...kemunculanBerikutnya(a) }, info, status }); setError(null); }
      })
      .catch((err) => { if (aktif) setError(err.message); });
    return () => { aktif = false; };
  }, [id, percobaan]));

  const muatUlang = () => setPercobaan((n) => n + 1);

  async function jalankan(jenis, aksi) {
    setSalahForm(null);
    setProses(jenis);
    try {
      await aksi();
      muatUlang();
    } catch (err) {
      setSalahForm(err.message);
    } finally {
      setProses(null);
    }
  }


  function sudahTransfer(order) {
    if (pengirim.trim().length < 2) { setSalahForm('Isi nama pemilik rekening pengirim'); return; }
    jalankan('bayar', async () => {
      await ApiService.konfirmasiTransfer(order.id, { sender_name: pengirim.trim(), note: catatan.trim() || null });
      setPengirim('');
      setCatatan('');
    });
  }

  function batalkan(order) {
    konfirmasi('Batalkan pesanan?', 'Slot Sorotan dilepas. Kalau sudah transfer, jangan batalkan: tekan "Saya sudah transfer".',
      'Batalkan', () => jalankan('batal', () => ApiService.batalkanSorotan(order.id)));
  }

  if (error) return <Layar><TombolKembali /><PesanError pesan={error} onCobaLagi={() => { setError(null); muatUlang(); }} /></Layar>;
  if (!data) return <Layar><TombolKembali /><Memuat /></Layar>;

  const { acara, info, status } = data;
  const order = status.open_order;
  const langkah = !order ? 0 : order.status === 'awaiting_payment' ? 1 : 2;
  const belumTerbit = !!acara.status && acara.status !== 'published';
  const terakhir = status.history[0];

  // Perkiraan masa tayang kalau disetujui hari ini (perpanjangan dihitung dari akhir Sorotan yang berjalan)
  // Minggu yang dibeli tidak boleh melewati akhir acara (acara yang sudah lewat tidak tampil di Beranda)
  const maksMinggu = Math.min(info.max_weeks, status.max_weeks ?? info.max_weeks);
  const durasi = Math.max(1, Math.min(minggu, maksMinggu));
  const mulai = status.featured ? tambahHari(dariISO(status.featured_until), 1) : new Date();
  const sampai = keISO(tambahHari(mulai, 7 * durasi - 1));
  const pesan = () => jalankan('pesan', () => ApiService.pesanSorotan(id, durasi));

  return (
    <Layar scroll>
      <TombolKembali />
      <Teks tebal="extrabold" ukuran={22}>Pasang Sorotan</Teks>
      <Teks ukuran={13} warna={warna.redup}>
        Acaramu tampil di bagian Sorotan Beranda dan paling atas di Kalender, dengan label berbayar.
      </Teks>

      <View style={{ gap: 6 }}>
        <Teks tebal="bold" ukuran={13} warna={warna.redup}>PRATINJAU DI BERANDA</Teks>
        <KartuSorotan acara={acara} lebar="100%" />
      </View>

      {!info.open ? (
        <View style={styles.info}>
          <Feather name="clock" size={18} color={warna.primer} />
          <Teks ukuran={13} style={{ flex: 1 }}>
            Pembayaran Sorotan belum dibuka. Hubungi kurator Kisah & Kalender Budaya untuk informasi.
          </Teks>
        </View>
      ) : belumTerbit && !order ? (
        <View style={styles.info}>
          <Feather name="alert-circle" size={18} color={warna.primer} />
          <Teks ukuran={13} style={{ flex: 1 }}>
            {acara.status === 'rejected'
              ? 'Sorotan hanya untuk acara yang tampil di Kalender. Acara ini ditolak kurator; ubah dan ajukan ulang dulu.'
              : 'Sorotan hanya untuk acara yang sudah tampil di Kalender. Tunggu acaramu disetujui kurator dulu.'}
            {acara.featured_paused_since ? ` ${teksSorotanDijeda(acara)}` : ''}
          </Teks>
        </View>
      ) : (
        <>
          <Langkah aktif={langkah} />

          {/* Pesanan yang sudah dibuat tetap bisa dibayar atau dibatalkan walau acaranya sedang ditinjau ulang */}
          {belumTerbit && (
            <View style={styles.info}>
              <Feather name="alert-circle" size={18} color={warna.primer} />
              <Teks ukuran={13} style={{ flex: 1 }}>
                {acara.status === 'rejected'
                  ? 'Perubahan acaramu ditolak kurator, jadi Sorotan belum bisa diaktifkan. Ajukan ulang acaranya, '
                    + 'atau kurator menolak pesanan ini dan mengembalikan dananya.'
                  : 'Acaramu sedang dicek ulang kurator. Pesanan tetap bisa dibayar atau dibatalkan; Sorotan '
                    + 'diaktifkan setelah perubahan acara disetujui.'}
                {acara.featured_paused_since ? ` ${teksSorotanDijeda(acara)}` : ''}
              </Teks>
            </View>
          )}

          {status.featured && (
            <View style={styles.info}>
              <Feather name="star" size={18} color={warna.primer} />
              <Teks ukuran={13} style={{ flex: 1 }}>
                Sorotan aktif sampai <Teks tebal="bold" ukuran={13}>{formatPanjang(status.featured_until)}</Teks>.
                {!order ? ' Pesanan baru akan memperpanjangnya.' : ''}
              </Teks>
            </View>
          )}

          {terakhir && !order && (terakhir.status === 'rejected' || terakhir.status === 'expired') && (
            <View style={[styles.info, { backgroundColor: '#FDECEC' }]}>
              <Feather name="info" size={18} color={warna.merah} />
              <Teks ukuran={13} style={{ flex: 1 }}>
                {terakhir.status === 'rejected'
                  ? `Pesanan terakhir ditolak kurator: ${terakhir.decision_note}`
                  : 'Pesanan terakhir kedaluwarsa karena belum dikonfirmasi transfer.'}
              </Teks>
            </View>
          )}

          {langkah === 0 && (
            maksMinggu < 1 ? (
              <View style={styles.info}>
                <Feather name="calendar" size={18} color={warna.primer} />
                <Teks ukuran={13} style={{ flex: 1 }}>
                  {status.featured
                    ? 'Sorotan yang berjalan sudah sampai akhir acara, jadi tidak perlu diperpanjang.'
                    : 'Acara ini sudah selesai, jadi Sorotan tidak bisa dipasang.'}
                </Teks>
              </View>
            ) : !status.slot_available ? (
              <View style={styles.info}>
                <Feather name="slash" size={18} color={warna.primer} />
                <Teks ukuran={13} style={{ flex: 1 }}>
                  Slot Sorotan di wilayah ini sedang penuh (maks. {info.max_per_region}). Coba lagi setelah ada yang berakhir.
                </Teks>
              </View>
            ) : (
              <View style={styles.kartu}>
                <Teks tebal="bold" ukuran={15}>Berapa lama?</Teks>
                <View style={styles.pilihan}>
                  {Array.from({ length: maksMinggu }, (_, i) => i + 1).map((n) => (
                    <Chip key={n} label={`${n} minggu`} aktif={durasi === n} onPress={() => setMinggu(n)} />
                  ))}
                </View>
                {status.event_end && maksMinggu < info.max_weeks ? (
                  <Teks ukuran={11} warna={warna.redup}>
                    Acara selesai {formatPanjang(status.event_end)}, jadi Sorotan paling lama {maksMinggu} minggu.
                  </Teks>
                ) : null}
                <View style={styles.garis} />
                <Baris label="Harga per minggu" nilai={formatRupiah(info.price_per_week)} />
                <Baris label="Durasi" nilai={`${durasi} minggu`} />
                <Baris label={status.featured ? 'Diperpanjang sampai' : 'Tayang sampai (perkiraan)'} nilai={formatPanjang(sampai)} />
                <View style={styles.garis} />
                <Baris label="Total" nilai={formatRupiah(info.price_per_week * durasi)} tebal />
                <Teks ukuran={11} warna={warna.redup}>
                  Kode unik 3 digit ditambahkan ke nominal transfer supaya pembayaranmu mudah dikenali.
                  Masa tayang dihitung sejak kurator memverifikasi pembayaran.
                </Teks>
                {salahForm ? <Teks tebal="medium" ukuran={12} warna={warna.merah}>{salahForm}</Teks> : null}
                <Tombol label="Buat Pesanan" ikon="shopping-bag" loading={proses === 'pesan'} onPress={pesan} />
              </View>
            )
          )}

          {langkah === 1 && (
            <View style={styles.kartu}>
              <Teks tebal="bold" ukuran={15}>Transfer sebelum {formatWaktu(order.expires_at)}</Teks>
              <Salin label="Nominal transfer (tepat sampai 3 digit terakhir)" nilai={formatRupiah(order.amount)}
                teksSalin={order.amount} besar />
              <Teks ukuran={11} warna={warna.redup}>
                {formatRupiah(order.price_per_week * order.weeks)} untuk {order.weeks} minggu + kode unik {order.unique_code}
              </Teks>
              <View style={styles.garis} />
              <Baris label="Bank" nilai={order.payment.bank} />
              <Salin label="Nomor rekening" nilai={order.payment.account_number} />
              <Baris label="Atas nama" nilai={order.payment.account_name} />
              <View style={styles.garis} />
              <Teks tebal="bold" ukuran={14}>Sudah transfer?</Teks>
              <Input label="Nama pemilik rekening pengirim" ikon="user" placeholder="Sesuai nama di rekeningmu"
                value={pengirim} onChangeText={setPengirim} maxLength={100} />
              <Input label="Catatan (opsional)" placeholder="Contoh: transfer dari BCA mobile pukul 14.10"
                value={catatan} onChangeText={setCatatan} maxLength={300} />
              {salahForm ? <Teks tebal="medium" ukuran={12} warna={warna.merah}>{salahForm}</Teks> : null}
              <Tombol label="Saya Sudah Transfer" ikon="check-circle" loading={proses === 'bayar'}
                disabled={!!proses} onPress={() => sudahTransfer(order)} />
              <Tombol label="Batalkan Pesanan" ikon="x" sekunder loading={proses === 'batal'}
                disabled={!!proses} onPress={() => batalkan(order)} />
            </View>
          )}

          {langkah === 2 && (
            <View style={styles.kartu}>
              <View style={styles.judulBaris}>
                <Feather name="clock" size={18} color={warna.primer} />
                <Teks tebal="bold" ukuran={15}>Menunggu verifikasi kurator</Teks>
              </View>
              <Teks ukuran={13} style={{ lineHeight: 19 }}>
                Kurator mencocokkan transfermu dengan mutasi rekening. Sorotan aktif begitu pembayaran terverifikasi.
              </Teks>
              <View style={styles.garis} />
              <Baris label="Nominal" nilai={formatRupiah(order.amount)} />
              <Baris label="Durasi" nilai={`${order.weeks} minggu`} />
              <Baris label="Pengirim" nilai={order.sender_name} />
              <Tombol label="Perbarui status" ikon="refresh-cw" sekunder onPress={muatUlang} />
            </View>
          )}

          {status.history.length > 0 && (
            <View style={{ gap: 8 }}>
              <Teks tebal="bold" ukuran={13} warna={warna.redup}>RIWAYAT PESANAN</Teks>
              {status.history.map((o) => {
                const [label, w] = STATUS_RIWAYAT[o.status] || [o.status, warna.redup];
                return (
                  <View key={o.id} style={styles.riwayat}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Teks tebal="semibold" ukuran={13}>{o.weeks} minggu · {formatRupiah(o.amount)}</Teks>
                      <Teks ukuran={11} warna={warna.redup}>
                        {formatPanjang(o.created_at.slice(0, 10))}
                        {o.featured_until ? ` · tayang sampai ${formatPanjang(o.featured_until)}` : ''}
                      </Teks>
                    </View>
                    <Teks tebal="bold" ukuran={11} warna={w}>{label.toUpperCase()}</Teks>
                  </View>
                );
              })}
            </View>
          )}
        </>
      )}
    </Layar>
  );
}

const styles = StyleSheet.create({
  langkah: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: warna.abuMenu, borderRadius: 14, padding: 12 },
  langkahItem: { flex: 1, alignItems: 'center', gap: 4 },
  bulatan: {
    width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: warna.abuInput,
  },
  info: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: warna.abuMenu, borderRadius: 14, padding: 14 },
  kartu: { backgroundColor: warna.es, borderRadius: 14, padding: 14, gap: 10 },
  pilihan: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  garis: { height: 1, backgroundColor: warna.garis },
  baris: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  judulBaris: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  salin: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tombolSalin: {
    flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: warna.primer,
    borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5,
  },
  riwayat: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: warna.abuMenu, borderRadius: 12, padding: 12 },
});

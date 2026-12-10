// Acara yang diajukan pengguna (penyelenggara): status tinjauan, catatan kurator,
// dan tombol Pasang Sorotan (listing berbayar di Beranda, lihat PesanSorotanScreen).
import { useCallback, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import Tombol from '../components/Tombol';
import TombolKembali from '../components/TombolKembali';
import { Memuat, PesanError, Kosong } from '../components/Status';
import ApiService from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { warna } from '../theme';
import { formatPanjang, formatRentang, kemunculanBerikutnya } from '../utils/tanggal';
import { teksSorotanDijeda } from '../utils/sorotan';
import { formatRupiah } from '../utils/uang';

// Status pesanan Sorotan untuk acara yang sudah dihapus kurator
const STATUS_PESANAN = {
  awaiting_payment: 'Belum dibayar',
  awaiting_verification: 'Menunggu verifikasi kurator',
  approved: 'Disetujui',
  rejected: 'Ditolak',
  cancelled: 'Dibatalkan',
  expired: 'Kedaluwarsa',
};

const STATUS = {
  in_review: ['Dicek kurator', warna.aksen],
  published: ['Tampil di Kalender', warna.hijau],
  rejected: ['Ditolak', warna.merah],
};

export default function AcaraSayaScreen({ navigation }) {
  // Kurator tidak memesan Sorotan (aturan R6 di SKENARIO-UJI): ajakan dan tombolnya disembunyikan
  const kurator = useAuth().user?.role === 'curator';
  const [items, setItems] = useState(null);
  const [pesananTerhapus, setPesananTerhapus] = useState([]);
  const [error, setError] = useState(null);

  const ambil = useCallback(async () => {
    setError(null);
    try {
      const [acara, pesanan] = await Promise.all([
        ApiService.getMyEvents(),
        // Kalau daftar pesanan gagal dimuat, daftar acara tetap tampil
        ApiService.getPesananSorotanSaya().catch(() => ({ items: [] })),
      ]);
      setItems(acara.items);
      // Acara yang dihapus kurator hilang dari daftar acara, tapi pesanan Sorotannya tetap perlu terlihat
      setPesananTerhapus(pesanan.items.filter((o) => o.event_status === 'deleted'
        && ['awaiting_verification', 'approved', 'rejected'].includes(o.status)));
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useFocusEffect(useCallback(() => { ambil(); }, [ambil]));

  return (
    <Layar scroll>
      <TombolKembali label={navigation.getState().routes[0]?.name === 'Beranda' ? 'Beranda' : 'Profil'} />
      <Teks tebal="extrabold" ukuran={22}>Acara Saya</Teks>
      <Teks ukuran={13} warna={warna.redup}>Acara yang kamu ajukan ke Kalender Budaya</Teks>

      {!kurator && (
      <View style={styles.info}>
        <View style={styles.baris}>
          <Feather name="star" size={16} color={warna.primer} />
          <Teks tebal="bold" ukuran={14}>Mau acaramu tampil paling atas?</Teks>
        </View>
        <Teks ukuran={12} style={{ lineHeight: 18 }}>
          Pasang Sorotan: acaramu tampil di bagian Sorotan Beranda dan paling atas di Kalender, dengan label
          berbayar. Untuk acara yang sudah tampil di Kalender, maksimal 3 Sorotan per wilayah.
          Tekan tombol Pasang Sorotan pada acaramu di bawah.
        </Teks>
      </View>
      )}

      <Tombol label="Ajukan Acara Baru" ikon="plus" onPress={() => navigation.navigate('FormAcara')} />

      {error ? <PesanError pesan={error} onCobaLagi={ambil} />
        : !items ? <Memuat />
          : items.length === 0 ? <Kosong ikon="calendar" pesan="Belum ada acara yang kamu ajukan." />
            : items.map((a) => {
              const [label, w] = STATUS[a.status] || [a.status, warna.redup];
              return (
                <Pressable key={a.id} onPress={() => navigation.navigate('DetailAcara', { id: a.id })}
                  style={({ pressed }) => [styles.kartu, pressed && { opacity: 0.8 }]}>
                  <Teks tebal="bold" ukuran={14}>{a.name}</Teks>
                  <Teks ukuran={12} warna={warna.redup}>
                    {(({ start_date: m, end_date: s }) => formatRentang(m, s))(kemunculanBerikutnya(a))}
                  </Teks>
                  <View style={styles.baris}>
                    <View style={[styles.status, { backgroundColor: w }]}>
                      <Teks tebal="bold" ukuran={10} warna={warna.putih}>{label.toUpperCase()}</Teks>
                    </View>
                    {a.featured && (
                      <Teks tebal="semibold" ukuran={11} warna={warna.primer}>
                        Sorotan sampai {formatPanjang(a.featured_until)}
                      </Teks>
                    )}
                    {a.featured_paused_since ? (
                      <Teks tebal="semibold" ukuran={11} warna={warna.redup}>{teksSorotanDijeda(a)}</Teks>
                    ) : null}
                    {a.pending_changes ? (
                      <View style={[styles.status, { backgroundColor: warna.aksen }]}>
                        <Teks tebal="bold" ukuran={10} warna={warna.putih}>PERUBAHAN DICEK</Teks>
                      </View>
                    ) : null}
                  </View>
                  {a.review_note && !a.pending_changes ? (
                    <Teks ukuran={12} warna={warna.redup}>
                      {a.status === 'published' ? 'Perubahan terakhir ditolak' : 'Catatan kurator'}: {a.review_note}
                    </Teks>
                  ) : null}
                  {a.status === 'published' && !kurator && (
                    <Pressable onPress={() => navigation.navigate('PesanSorotan', { id: a.id })} hitSlop={6}
                      style={({ pressed }) => [styles.tombolSorotan, pressed && { opacity: 0.7 }]}>
                      <Feather name="star" size={13} color={warna.putih} />
                      <Teks tebal="semibold" ukuran={12} warna={warna.putih}>
                        {a.featured ? 'Perpanjang Sorotan' : 'Pasang Sorotan'}
                      </Teks>
                    </Pressable>
                  )}
                </Pressable>
              );
            })}

      {pesananTerhapus.length > 0 && (
        <View style={{ gap: 8 }}>
          <Teks tebal="bold" ukuran={14}>Pesanan Sorotan untuk acara yang dihapus</Teks>
          <Teks ukuran={12} warna={warna.redup}>
            Acaranya dihapus kurator. Transfer yang belum diaktifkan ditolak dan dikembalikan oleh kurator.
          </Teks>
          {pesananTerhapus.map((o) => (
            <View key={o.id} style={styles.kartu}>
              <Teks tebal="bold" ukuran={14}>{o.event_name}</Teks>
              <Teks ukuran={12} warna={warna.redup}>
                {formatRupiah(o.amount)} · {o.weeks} minggu · {STATUS_PESANAN[o.status] || o.status}
              </Teks>
              {o.decision_note ? <Teks ukuran={12}>Catatan kurator: {o.decision_note}</Teks> : null}
            </View>
          ))}
        </View>
      )}
    </Layar>
  );
}

const styles = StyleSheet.create({
  info: { backgroundColor: warna.abuMenu, borderRadius: 14, padding: 14, gap: 8 },
  kartu: { backgroundColor: warna.es, borderRadius: 14, padding: 14, gap: 6 },
  baris: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  status: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  tombolSorotan: {
    flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', marginTop: 2,
    backgroundColor: warna.primer, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6,
  },
});

// Acara yang diajukan pengguna (penyelenggara): status tinjauan, catatan kurator,
// dan cara memasang Sorotan (listing berbayar, MVP: transfer manual).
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
import { SOROTAN } from '../config';
import { warna } from '../theme';
import { formatPanjang, formatRentang } from '../utils/tanggal';

const STATUS = {
  in_review: ['Dicek kurator', warna.tan],
  published: ['Tampil di Kalender', warna.hijau],
  rejected: ['Ditolak', warna.merah],
};

export default function AcaraSayaScreen({ navigation }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);

  const ambil = useCallback(async () => {
    setError(null);
    try {
      setItems((await ApiService.getMyEvents()).items);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useFocusEffect(useCallback(() => { ambil(); }, [ambil]));

  return (
    <Layar scroll>
      <TombolKembali label="Profil" />
      <Teks tebal="extrabold" ukuran={22}>Acara Saya</Teks>
      <Teks ukuran={13} warna={warna.redup}>Acara yang kamu ajukan ke Kalender Budaya</Teks>

      <View style={styles.info}>
        <View style={styles.baris}>
          <Feather name="star" size={16} color={warna.cokelat} />
          <Teks tebal="bold" ukuran={14}>Mau acaramu tampil paling atas?</Teks>
        </View>
        <Teks ukuran={12} style={{ lineHeight: 18 }}>
          Pasang Sorotan {SOROTAN.harga}. Acara tampil paling atas di Kalender dengan label Sorotan.
          Hanya untuk acara yang sudah tampil di Kalender, maksimal 3 Sorotan per wilayah.
        </Teks>
        {SOROTAN.rekening && SOROTAN.kontak ? (
          <Teks ukuran={12} style={{ lineHeight: 18 }}>
            1. Transfer ke {SOROTAN.rekening}{'\n'}
            2. Kirim bukti transfer dan nama acara ke {SOROTAN.kontak}{'\n'}
            3. Kurator mengaktifkan Sorotan setelah dana diterima
          </Teks>
        ) : (
          <Teks ukuran={12} style={{ lineHeight: 18 }}>
            Pembayaran Sorotan belum dibuka. Hubungi kurator Kisah & Kalender Budaya untuk informasi.
          </Teks>
        )}
      </View>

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
                  <Teks ukuran={12} warna={warna.redup}>{formatRentang(a.start_date, a.end_date)}</Teks>
                  <View style={styles.baris}>
                    <View style={[styles.status, { backgroundColor: w }]}>
                      <Teks tebal="bold" ukuran={10} warna={warna.putih}>{label.toUpperCase()}</Teks>
                    </View>
                    {a.featured && (
                      <Teks tebal="semibold" ukuran={11} warna={warna.cokelat}>
                        Sorotan sampai {formatPanjang(a.featured_until)}
                      </Teks>
                    )}
                  </View>
                  {a.review_note ? <Teks ukuran={12} warna={warna.redup}>Catatan kurator: {a.review_note}</Teks> : null}
                </Pressable>
              );
            })}
    </Layar>
  );
}

const styles = StyleSheet.create({
  info: { backgroundColor: warna.abuMenu, borderRadius: 14, padding: 14, gap: 8 },
  kartu: { backgroundColor: warna.krem, borderRadius: 14, padding: 14, gap: 6 },
  baris: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  status: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
});

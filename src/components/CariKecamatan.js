// Pilih kecamatan dengan mengetik namanya (minimal 2 huruf), lalu ketuk salah satu saran.
// Dipakai di Daftar, Edit Profil, Tulis Kisah, dan form acara supaya perilakunya sama di semua tempat.
// nilai: { code, name, kabkota } atau null. Untuk kode yang sudah tersimpan pakai ApiService.wilayah(code).
import { useEffect, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Teks from './Teks';
import Input from './Input';
import ApiService from '../services/ApiService';
import { warna } from '../theme';

export default function CariKecamatan({
  label, keterangan, nilai, onUbah, error, ikon = 'map-pin', labelHapus = 'Hapus kecamatan',
}) {
  const [cari, setCari] = useState('');
  const [saran, setSaran] = useState([]);

  useEffect(() => {
    if (nilai || cari.trim().length < 2) return;
    const t = setTimeout(async () => {
      try {
        const hasil = await ApiService.searchRegionCodes(cari.trim());
        setSaran(hasil.items.slice(0, 5));
      } catch { setSaran([]); }
    }, 300);
    return () => clearTimeout(t);
  }, [cari, nilai]);

  const tampilSaran = nilai || cari.trim().length < 2 ? [] : saran;

  return (
    <View style={{ gap: 6 }}>
      {label ? (
        <View style={{ gap: 2 }}>
          <Teks tebal="semibold" ukuran={12}>{label}</Teks>
          {keterangan ? <Teks ukuran={11} warna={warna.redup}>{keterangan}</Teks> : null}
        </View>
      ) : null}
      {nilai ? (
        <View style={styles.terpilih}>
          <Feather name={ikon} size={16} color={warna.primer} />
          <Teks tebal="semibold" style={{ flex: 1 }}>
            {nilai.name}{nilai.kabkota ? `, ${nilai.kabkota}` : ''}
          </Teks>
          <Pressable onPress={() => onUbah(null)} hitSlop={10} accessibilityRole="button" accessibilityLabel={labelHapus}>
            <Feather name="x" size={18} color={warna.redup} />
          </Pressable>
        </View>
      ) : (
        <>
          <Input ikon="map-pin" placeholder="Ketik nama kecamatan..." value={cari} onChangeText={setCari} error={error} />
          {tampilSaran.map((r) => (
            <Pressable key={r.code} style={styles.saran} accessibilityRole="button"
              onPress={() => { onUbah(r); setCari(''); }}>
              <Teks tebal="semibold" ukuran={13}>{r.name}</Teks>
              <Teks ukuran={11} warna={warna.redup}>{r.kabkota}</Teks>
            </Pressable>
          ))}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  terpilih: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: warna.es,
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 12,
  },
  saran: { backgroundColor: warna.abuMenu, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
});

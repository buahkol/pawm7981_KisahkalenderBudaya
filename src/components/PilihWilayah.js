// Baris pil wilayah budaya ("Semua wilayah", Bandung Kota, Bandung Barat, ...), untuk
// filter "per wilayah" di Jelajah (US-05) dan Kalender (US-06). Gayanya sama dengan pil jenis di Jelajah.
// nilai: id wilayah budaya (mis. 'reg_bandung_kota') atau '' untuk semua wilayah.
// Kalau daftar wilayah gagal dimuat, baris ini tidak tampil dan daftar tetap memuat semua wilayah.
import { useEffect, useState } from 'react';
import { ScrollView, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Teks from './Teks';
import ApiService from '../services/ApiService';
import { warna } from '../theme';

function Pil({ label, aktif, onPress, ikon }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: aktif }}
      style={[styles.pil, aktif && { backgroundColor: warna.primer }]}>
      {ikon ? <Feather name={ikon} size={13} color={aktif ? warna.putih : warna.redup} /> : null}
      <Teks tebal="semibold" ukuran={12} warna={aktif ? warna.putih : warna.redup}>{label}</Teks>
    </Pressable>
  );
}

export default function PilihWilayah({ nilai, onUbah }) {
  const [wilayah, setWilayah] = useState([]);

  useEffect(() => {
    let batal = false;
    ApiService.getRegions()
      .then((hasil) => { if (!batal) setWilayah(hasil.items); })
      .catch((err) => console.warn('Gagal memuat wilayah budaya:', err?.status, err?.message));
    return () => { batal = true; };
  }, []);

  if (wilayah.length === 0) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
      <Pil label="Semua wilayah" ikon="map" aktif={!nilai} onPress={() => onUbah('')} />
      {wilayah.map((w) => (
        <Pil key={w.id} label={w.name} aktif={nilai === w.id} onPress={() => onUbah(nilai === w.id ? '' : w.id)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pil: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: warna.abuInput,
  },
});

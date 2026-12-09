// Baris chip wilayah budaya ("Semua wilayah", Bandung Kota, Bandung Barat, ...), untuk
// filter "per wilayah" di Beranda (US-05) dan Kalender (US-06).
// nilai: id wilayah budaya (mis. 'reg_bandung_kota') atau '' untuk semua wilayah.
// Kalau daftar wilayah gagal dimuat, baris ini tidak tampil dan daftar tetap memuat semua wilayah.
import { useEffect, useState } from 'react';
import BarisGulir from './BarisGulir';
import Chip from './Chip';
import ApiService from '../services/ApiService';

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
    <BarisGulir gap={8}>
      <Chip label="Semua wilayah" aktif={!nilai} onPress={() => onUbah('')} />
      {wilayah.map((w) => (
        <Chip key={w.id} label={w.name} aktif={nilai === w.id} onPress={() => onUbah(nilai === w.id ? '' : w.id)} />
      ))}
    </BarisGulir>
  );
}

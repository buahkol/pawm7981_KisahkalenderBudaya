// Penanda "Ada wisata terdekat" untuk daftar kisah. Katalog Tempat Jelajah Rute diambil sekali
// (ApiService menyimpannya di cache). Kalau gagal, penandanya tidak muncul dan daftar tetap tampil.
import { useCallback, useEffect, useState } from 'react';
import ApiService from '../services/ApiService';
import { tempatUntukKisah } from './lokasi';

export default function useWisata() {
  const [katalog, setKatalog] = useState([]);
  useEffect(() => {
    let batal = false;
    ApiService.getKatalogTempat()
      .then((items) => { if (!batal) setKatalog(items); })
      .catch(() => {});
    return () => { batal = true; };
  }, []);
  // Aturannya sama dengan Detail Kisah (tempatUntukKisah), tapi cadangan "kecamatan yang sama"
  // tidak dihitung karena belum tentu dekat.
  return useCallback((k) => {
    if (katalog.length === 0) return false;
    const t = tempatUntukKisah(katalog, k);
    return t.lokasi.length > 0 || (!t.dariKecamatan && t.lain.length > 0);
  }, [katalog]);
}

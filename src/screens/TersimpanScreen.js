import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import KartuKisah from '../components/KartuKisah';
import TombolKembali from '../components/TombolKembali';
import { Memuat, PesanError, Kosong } from '../components/Status';
import ApiService from '../services/ApiService';
import { warna } from '../theme';

export default function TersimpanScreen({ navigation }) {
  const [kisah, setKisah] = useState(null);
  const [error, setError] = useState(null);

  const ambil = useCallback(async () => {
    setError(null);
    try {
      const hasil = await ApiService.getSavedStories();
      setKisah(hasil.items);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // Muat ulang setiap kali layar ini tampil (misal setelah menghapus simpanan di Detail)
  useFocusEffect(useCallback(() => { ambil(); }, [ambil]));

  return (
    <Layar scroll>
      <TombolKembali label="Profil" />
      <Teks tebal="extrabold" ukuran={22}>Kisah Tersimpan</Teks>
      {kisah && <Teks ukuran={13} warna={warna.redup}>{kisah.length} kisah kamu simpan</Teks>}
      {error ? <PesanError pesan={error} onCobaLagi={ambil} />
        : !kisah ? <Memuat />
          : kisah.length === 0 ? <Kosong ikon="bookmark" pesan="Belum ada kisah tersimpan." />
            : kisah.map((k) => (
              // Detail kisah ada di stack Beranda, jadi pindah tab dulu
              <KartuKisah key={k.id} kisah={k}
                onPress={() => navigation.navigate('BerandaTab', { screen: 'DetailKisah', params: { id: k.id } })} />
            ))}
    </Layar>
  );
}

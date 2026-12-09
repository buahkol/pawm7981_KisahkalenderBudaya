import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import FotoKisah from '../components/FotoKisah';
import LabelJenis from '../components/LabelJenis';
import Tombol from '../components/Tombol';
import TombolKembali from '../components/TombolKembali';
import Panel from '../components/Panel';
import KartuTempat from '../components/KartuTempat';
import Input from '../components/Input';
import { Memuat, PesanError } from '../components/Status';
import ApiService from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { konfirmasi, beriTahu } from '../utils/konfirmasi';
import { bukaTautan, tautanAman } from '../utils/tautan';
import { warna } from '../theme';
import { keISO } from '../utils/tanggal';

export default function DetailKisahScreen({ route, navigation }) {
  const { id } = route.params; // id dikirim dari Beranda lewat navigation.navigate
  const [kisah, setKisah] = useState(null);
  const [error, setError] = useState(null);
  const [menyimpan, setMenyimpan] = useState(false);
  // Tempat dari Katalog Tempat Jelajah Rute: { lokasi, lain, judulLain, sumber } atau { gagal: true }
  const [tempat, setTempat] = useState(null);
  const { user } = useAuth();
  const kurator = user?.role === 'curator';
  const [alasanTurun, setAlasanTurun] = useState('');
  const [menurunkan, setMenurunkan] = useState(false);

  const [percobaan, setPercobaan] = useState(0); // naik 1 setiap tombol "Coba lagi" ditekan

  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const hasil = await ApiService.getStory(id);
        if (batal) return;
        setKisah(hasil);
        setError(null);
        // Tempat yang berkaitan dengan kisah ini. Kalau Jelajah Rute gagal, kisah tetap tampil.
        try {
          const t = await ApiService.getTempatKisah(hasil);
          if (!batal) setTempat(t);
        } catch {
          if (!batal) setTempat({ gagal: true });
        }
      } catch (err) {
        if (!batal) setError(err.message);
      }
    })();
    return () => { batal = true; };
  }, [id, percobaan]);

  const cobaLagi = () => { setError(null); setPercobaan((n) => n + 1); };

  async function toggleSimpan() {
    setMenyimpan(true);
    try {
      if (kisah.saved_by_me) {
        await ApiService.unsaveStory(id);
        setKisah({ ...kisah, saved_by_me: false, save_count: kisah.save_count - 1 });
      } else {
        await ApiService.saveStory(id);
        setKisah({ ...kisah, saved_by_me: true, save_count: kisah.save_count + 1 });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setMenyimpan(false);
    }
  }

  const hariIni = keISO(new Date());
  // Kosong kalau tidak ada tempat terkait atau Jelajah Rute gagal: bagiannya disembunyikan
  const lokasi = tempat?.lokasi || [];
  const lain = tempat?.lain || [];
  // Kurator: turunkan kisah yang ternyata bermasalah (data pribadi, SARA). Penulis melihat alasannya.
  function turunkan() {
    if (alasanTurun.trim().length < 3) { setError('Tulis alasan penurunan untuk penulis.'); return; }
    konfirmasi('Turunkan kisah ini?', `${kisah.title}\nKisah hilang dari Beranda dan simpanan pembaca.`, 'Turunkan', async () => {
      setMenurunkan(true);
      try {
        await ApiService.takedownStory(id, alasanTurun.trim());
        beriTahu('Kisah diturunkan', 'Penulis bisa melihat alasannya di Kiriman Saya.');
        navigation.goBack();
      } catch (err) {
        setError(err.message);
        setMenurunkan(false);
      }
    });
  }

  if (error && !kisah) return <Layar><TombolKembali /><PesanError pesan={error} onCobaLagi={cobaLagi} /></Layar>;
  if (!kisah) return <Layar><TombolKembali /><Memuat /></Layar>;

  return (
    <Layar scroll>
      <TombolKembali />
      <FotoKisah kisah={kisah} tinggi={180} />
      {kisah.image_url && kisah.image_credit ? (
        // Kredit wajib untuk lisensi CC: pembuat, lisensi, dan tautan ke halaman berkasnya
        <Teks ukuran={10} warna={tautanAman(kisah.image_page) ? warna.cokelat : warna.redup} numberOfLines={2}
          onPress={tautanAman(kisah.image_page) ? () => bukaTautan(kisah.image_page) : undefined}>
          Foto: {kisah.image_credit} · {kisah.image_license} · Wikimedia Commons
        </Teks>
      ) : null}
      <LabelJenis jenis={kisah.type} />
      <Teks tebal="extrabold" ukuran={20}>{kisah.title}</Teks>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
        <Feather name="map-pin" size={13} color={warna.redup} />
        <Teks tebal="medium" ukuran={12} warna={warna.redup}>{ApiService.regionName(kisah.region_code)}</Teks>
        <View style={{ width: 8 }} />
        <Feather name="eye" size={13} color={warna.redup} />
        <Teks tebal="medium" ukuran={12} warna={warna.redup}>{kisah.read_count_7d}</Teks>
        <View style={{ width: 8 }} />
        <Feather name="bookmark" size={13} color={warna.redup} />
        <Teks tebal="medium" ukuran={12} warna={warna.redup}>{kisah.save_count}</Teks>
      </View>
      <Teks ukuran={14} style={{ lineHeight: 22 }}>{kisah.body}</Teks>
      {kisah.sources?.length ? (
        <View style={{ gap: 4 }}>
          <Teks tebal="semibold" ukuran={12} warna={warna.redup}>Sumber</Teks>
          {kisah.sources.map((s, i) => (
            <Teks key={i} ukuran={12} warna={tautanAman(s.url_or_ref) ? warna.cokelat : warna.gelap}
              onPress={tautanAman(s.url_or_ref) ? () => bukaTautan(s.url_or_ref) : undefined}>
              {s.url_or_ref}
            </Teks>
          ))}
        </View>
      ) : null}
      <Teks ukuran={11} warna={warna.redup}>Ditulis oleh {kisah.author_display}</Teks>
      {lokasi.length > 0 && (
        <Panel judul="Lokasi kisah ini" sumber={tempat.sumber}>
          {lokasi.map((x) => (
            <KartuTempat key={x.id} tempat={x} tanggal={hariIni} keteranganHari="hari ini" />
          ))}
        </Panel>
      )}
      {lain.length > 0 && (
        <Panel judul={tempat.judulLain} sumber={tempat.sumber}>
          {lain.map((x) => (
            <KartuTempat key={x.id} tempat={x} tanggal={hariIni} keteranganHari="hari ini" />
          ))}
        </Panel>
      )}
      {error ? <Teks ukuran={12} warna={warna.merah}>{error}</Teks> : null}
      <Tombol
        label={kisah.saved_by_me ? 'Hapus dari Tersimpan' : 'Simpan Kisah'}
        ikon="bookmark"
        sekunder={kisah.saved_by_me}
        loading={menyimpan}
        onPress={toggleSimpan}
      />
      {kurator && (
        <View style={{ gap: 8, marginTop: 8 }}>
          <Teks tebal="bold" ukuran={13} warna={warna.redup}>MENU KURATOR</Teks>
          <Input label="Alasan menurunkan kisah" placeholder="Contoh: memuat alamat rumah warga"
            value={alasanTurun} onChangeText={setAlasanTurun} maxLength={1000} />
          <Tombol label="Turunkan kisah" ikon="eye-off" sekunder loading={menurunkan} onPress={turunkan} />
        </View>
      )}
    </Layar>
  );
}

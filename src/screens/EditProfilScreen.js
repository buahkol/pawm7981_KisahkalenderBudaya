// Edit profil: ubah nama tampilan dan kecamatan asal (PATCH /api/me), serta ganti kata sandi
// (POST /api/me/password). Dua bagian ini disimpan terpisah dengan tombolnya masing-masing.
// Email dan peran tidak bisa diubah dari sini.
import { useEffect, useRef, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import Input from '../components/Input';
import Tombol from '../components/Tombol';
import TombolKembali from '../components/TombolKembali';
import ApiService from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { beriTahu } from '../utils/konfirmasi';
import { warna } from '../theme';

const wilayahDari = (code) => (code ? { code, name: ApiService.regionName(code), kabkota: '' } : null);
const pesanError = (err) => (err.details?.length ? err.details.join('\n') : err.message);

export default function EditProfilScreen({ navigation }) {
  const { user, updateProfil } = useAuth();
  const [nama, setNama] = useState(user?.display_name || '');
  const [wilayah, setWilayah] = useState(() => wilayahDari(user?.home_region_code));
  const [cariWilayah, setCariWilayah] = useState('');
  const [saranWilayah, setSaranWilayah] = useState([]);
  const [errProfil, setErrProfil] = useState({});
  const [simpanProfil, setSimpanProfil] = useState(false);

  const [sandi, setSandi] = useState({ lama: '', baru: '', ulang: '' });
  const [errSandi, setErrSandi] = useState({});
  const [simpanSandi, setSimpanSandi] = useState(false);
  const kolomBaru = useRef(null);
  const kolomUlang = useRef(null);

  // Cari kecamatan saat user mengetik (minimal 2 huruf), sama seperti di form Tulis Kisah
  useEffect(() => {
    if (wilayah || cariWilayah.trim().length < 2) return;
    const t = setTimeout(async () => {
      try {
        const hasil = await ApiService.searchRegionCodes(cariWilayah.trim());
        setSaranWilayah(hasil.items.slice(0, 5));
      } catch { setSaranWilayah([]); }
    }, 300);
    return () => clearTimeout(t);
  }, [cariWilayah, wilayah]);

  const tampilSaran = wilayah || cariWilayah.trim().length < 2 ? [] : saranWilayah;
  const kodeBaru = wilayah?.code || null;
  const profilBerubah = nama.trim() !== (user?.display_name || '') || kodeBaru !== (user?.home_region_code || null);

  async function simpanDataProfil() {
    const n = nama.trim();
    if (n.length < 2 || n.length > 60) {
      setErrProfil({ nama: 'Nama 2 sampai 60 karakter' });
      return;
    }
    setErrProfil({});
    setSimpanProfil(true);
    try {
      const data = {};
      if (n !== user?.display_name) data.display_name = n;
      if (kodeBaru !== (user?.home_region_code || null)) data.home_region_code = kodeBaru;
      await updateProfil(data);
      setNama(n);
      beriTahu('Profil disimpan', 'Kisah yang sudah terbit tetap memakai nama lama.');
      navigation.goBack();
    } catch (err) {
      setErrProfil({ umum: pesanError(err) });
    } finally {
      setSimpanProfil(false);
    }
  }

  async function simpanKataSandi() {
    const e = {};
    if (!sandi.lama) e.lama = 'Isi kata sandi yang sekarang';
    if (sandi.baru.length < 8) e.baru = 'Kata sandi baru minimal 8 karakter';
    else if (sandi.baru === sandi.lama) e.baru = 'Kata sandi baru harus berbeda';
    if (sandi.ulang !== sandi.baru) e.ulang = 'Kata sandi tidak sama';
    setErrSandi(e);
    if (Object.keys(e).length) return;
    setSimpanSandi(true);
    try {
      await ApiService.gantiKataSandi(sandi.lama, sandi.baru);
      setSandi({ lama: '', baru: '', ulang: '' });
      beriTahu('Kata sandi diganti', 'Pakai kata sandi baru saat masuk berikutnya.');
    } catch (err) {
      setErrSandi(err.status === 403 ? { lama: 'Kata sandi lama salah' } : { umum: pesanError(err) });
    } finally {
      setSimpanSandi(false);
    }
  }

  return (
    <Layar scroll>
      <TombolKembali label="Profil" />
      <Teks tebal="extrabold" ukuran={22}>Edit Profil</Teks>
      <Teks ukuran={13} warna={warna.redup}>{user?.email}</Teks>

      <Input label="Nama tampilan" ikon="user" placeholder="Nama kamu" value={nama} onChangeText={setNama}
        maxLength={60} autoComplete="name" textContentType="name" error={errProfil.nama} />

      <View style={{ gap: 6 }}>
        <View style={{ gap: 2 }}>
          <Teks tebal="semibold" ukuran={12}>Kecamatan asal (opsional)</Teks>
          <Teks ukuran={11} warna={warna.redup}>Tempat tinggalmu, untuk penanda kontributor lokal.</Teks>
        </View>
        {wilayah ? (
          <View style={styles.wilayahTerpilih}>
            <Feather name="home" size={16} color={warna.primer} />
            <Teks tebal="semibold" style={{ flex: 1 }}>
              {wilayah.name}{wilayah.kabkota ? `, ${wilayah.kabkota}` : ''}
            </Teks>
            <Pressable onPress={() => setWilayah(null)} hitSlop={10} accessibilityRole="button"
              accessibilityLabel="Hapus kecamatan asal">
              <Feather name="x" size={18} color={warna.redup} />
            </Pressable>
          </View>
        ) : (
          <>
            <Input ikon="map-pin" placeholder="Ketik nama kecamatan..." value={cariWilayah}
              onChangeText={setCariWilayah} />
            {tampilSaran.map((r) => (
              <Pressable key={r.code} style={styles.saran} onPress={() => { setWilayah(r); setCariWilayah(''); }}>
                <Teks tebal="semibold" ukuran={13}>{r.name}</Teks>
                <Teks ukuran={11} warna={warna.redup}>{r.kabkota}</Teks>
              </Pressable>
            ))}
          </>
        )}
      </View>

      {errProfil.umum ? <Teks tebal="medium" ukuran={12} warna={warna.merah}>{errProfil.umum}</Teks> : null}
      <Tombol label="Simpan Profil" ikon="check" onPress={simpanDataProfil} loading={simpanProfil}
        disabled={!profilBerubah} />

      <View style={styles.pemisah} />
      <Teks tebal="bold" ukuran={16}>Ganti Kata Sandi</Teks>
      <Input label="Kata sandi sekarang" ikon="lock" sandi value={sandi.lama}
        onChangeText={(v) => setSandi((s) => ({ ...s, lama: v }))} autoComplete="current-password"
        textContentType="password" returnKeyType="next" submitBehavior="submit"
        onSubmitEditing={() => kolomBaru.current?.focus()} error={errSandi.lama} />
      <Input ref={kolomBaru} label="Kata sandi baru" ikon="lock" sandi placeholder="Minimal 8 karakter" value={sandi.baru}
        onChangeText={(v) => setSandi((s) => ({ ...s, baru: v }))} autoComplete="new-password"
        textContentType="newPassword" returnKeyType="next" submitBehavior="submit"
        onSubmitEditing={() => kolomUlang.current?.focus()} error={errSandi.baru} />
      <Input ref={kolomUlang} label="Ulangi kata sandi baru" ikon="lock" sandi value={sandi.ulang}
        onChangeText={(v) => setSandi((s) => ({ ...s, ulang: v }))} autoComplete="new-password"
        textContentType="newPassword" returnKeyType="go" onSubmitEditing={simpanKataSandi} error={errSandi.ulang} />
      {errSandi.umum ? <Teks tebal="medium" ukuran={12} warna={warna.merah}>{errSandi.umum}</Teks> : null}
      <Tombol label="Ganti Kata Sandi" ikon="key" sekunder onPress={simpanKataSandi} loading={simpanSandi} />
    </Layar>
  );
}

const styles = StyleSheet.create({
  wilayahTerpilih: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: warna.es,
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 12,
  },
  saran: { backgroundColor: warna.abuMenu, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  pemisah: { height: 1, backgroundColor: warna.garis, marginVertical: 8 },
});

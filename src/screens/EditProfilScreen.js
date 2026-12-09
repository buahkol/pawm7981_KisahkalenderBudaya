// Edit profil: ubah nama tampilan dan kecamatan asal (PATCH /api/me), serta ganti kata sandi
// (POST /api/me/password; sesi di perangkat lain ikut keluar). Dua bagian ini disimpan terpisah.
// Email dan peran tidak bisa diubah dari sini.
import { useRef, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import Input from '../components/Input';
import Tombol from '../components/Tombol';
import TombolKembali from '../components/TombolKembali';
import CariKecamatan from '../components/CariKecamatan';
import ApiService from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { beriTahu } from '../utils/konfirmasi';
import { warna } from '../theme';

const pesanError = (err) => (err.details?.length ? err.details.join('\n') : err.message);

export default function EditProfilScreen({ navigation }) {
  const { user, updateProfil, gantiKataSandi } = useAuth();
  const [nama, setNama] = useState(user?.display_name || '');
  const [wilayah, setWilayah] = useState(() => ApiService.wilayah(user?.home_region_code));
  const [errProfil, setErrProfil] = useState({});
  const [simpanProfil, setSimpanProfil] = useState(false);

  const [sandi, setSandi] = useState({ lama: '', baru: '', ulang: '' });
  const [errSandi, setErrSandi] = useState({});
  const [simpanSandi, setSimpanSandi] = useState(false);
  const kolomBaru = useRef(null);
  const kolomUlang = useRef(null);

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
      beriTahu('Profil disimpan', 'Kisah yang sudah terbit tetap memakai nama dan label penulis setempat yang lama.');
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
      await gantiKataSandi(sandi.lama, sandi.baru);
      setSandi({ lama: '', baru: '', ulang: '' });
      beriTahu('Kata sandi diganti', 'Perangkat lain yang masih masuk dengan akun ini sudah dikeluarkan.');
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

      <CariKecamatan label="Kecamatan asal (opsional)" ikon="home" labelHapus="Hapus kecamatan asal"
        keterangan="Tempat tinggalmu. Kisah tentang wilayah budaya yang sama diberi label Penulis setempat."
        nilai={wilayah} onUbah={setWilayah} />

      {errProfil.umum ? <Teks tebal="medium" ukuran={12} warna={warna.merah}>{errProfil.umum}</Teks> : null}
      <Tombol label="Simpan Profil" ikon="check" onPress={simpanDataProfil} loading={simpanProfil}
        disabled={!profilBerubah} />

      <View style={styles.pemisah} />
      <Teks tebal="bold" ukuran={16}>Ganti Kata Sandi</Teks>
      <Input label="Kata sandi sekarang" ikon="lock" sandi value={sandi.lama}
        onChangeText={(v) => setSandi((s) => ({ ...s, lama: v }))} autoComplete="current-password" maxLength={128}
        textContentType="password" returnKeyType="next" submitBehavior="submit"
        onSubmitEditing={() => kolomBaru.current?.focus()} error={errSandi.lama} />
      <Input ref={kolomBaru} label="Kata sandi baru" ikon="lock" sandi placeholder="Minimal 8 karakter" value={sandi.baru}
        onChangeText={(v) => setSandi((s) => ({ ...s, baru: v }))} autoComplete="new-password" maxLength={128}
        textContentType="newPassword" returnKeyType="next" submitBehavior="submit"
        onSubmitEditing={() => kolomUlang.current?.focus()} error={errSandi.baru} />
      <Input ref={kolomUlang} label="Ulangi kata sandi baru" ikon="lock" sandi value={sandi.ulang}
        onChangeText={(v) => setSandi((s) => ({ ...s, ulang: v }))} autoComplete="new-password" maxLength={128}
        textContentType="newPassword" returnKeyType="go" onSubmitEditing={simpanKataSandi} error={errSandi.ulang} />
      {errSandi.umum ? <Teks tebal="medium" ukuran={12} warna={warna.merah}>{errSandi.umum}</Teks> : null}
      <Tombol label="Ganti Kata Sandi" ikon="key" sekunder onPress={simpanKataSandi} loading={simpanSandi} />
    </Layar>
  );
}

const styles = StyleSheet.create({
  pemisah: { height: 1, backgroundColor: warna.garis, marginVertical: 8 },
});

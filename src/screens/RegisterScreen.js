// Daftar: kerangka sama dengan Masuk (bagian atas navy lebih pendek + tombol kembali).
// Kecamatan asal opsional: dasar label "Penulis setempat" di kisah yang ditulis tentang daerahnya sendiri.
import { useRef, useState } from 'react';
import Input from '../components/Input';
import CariKecamatan from '../components/CariKecamatan';
import Tombol from '../components/Tombol';
import LayarAuth, { PesanGagal, TautanBawah } from '../components/LayarAuth';
import { useAuth } from '../context/AuthContext';

const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [form, setForm] = useState({ display_name: '', email: '', password: '', ulang: '', wilayah: null });
  const [error, setError] = useState({});
  const [loading, setLoading] = useState(false);
  const kolomEmail = useRef(null);
  const kolomSandi = useRef(null);
  const kolomUlang = useRef(null);

  // Satu fungsi untuk mengubah field mana pun: ubah('email')(teks)
  const ubah = (kunci) => (nilai) => setForm({ ...form, [kunci]: nilai });

  function validasi() {
    const e = {};
    if (form.display_name.trim().length < 2) e.display_name = 'Nama minimal 2 karakter';
    if (!POLA_EMAIL.test(form.email.trim())) e.email = 'Format email belum benar';
    if (form.password.length < 8) e.password = 'Kata sandi minimal 8 karakter';
    if (form.ulang !== form.password) e.ulang = 'Kata sandi tidak sama';
    setError(e);
    return Object.keys(e).length === 0;
  }

  async function daftar() {
    if (!validasi()) return;
    setLoading(true);
    try {
      await register({
        display_name: form.display_name.trim(), email: form.email.trim(), password: form.password,
        home_region_code: form.wilayah?.code || null,
      });
    } catch (err) {
      setError({ umum: err.message });
      setLoading(false);
    }
  }

  return (
    <LayarAuth kembali="Masuk" judul="Buat akun" subjudul="Akun baru otomatis menjadi kontributor kisah.">
      <Input label="Nama tampilan" ikon="user" placeholder="Nama kamu" value={form.display_name}
        onChangeText={ubah('display_name')} autoComplete="name" textContentType="name" returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => kolomEmail.current?.focus()}
        error={error.display_name} />
      <Input ref={kolomEmail} label="Email" ikon="mail" placeholder="nama@email.com" value={form.email}
        onChangeText={ubah('email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email"
        textContentType="emailAddress" returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => kolomSandi.current?.focus()} error={error.email} />
      <Input ref={kolomSandi} label="Kata sandi" ikon="lock" sandi placeholder="Minimal 8 karakter" value={form.password}
        onChangeText={ubah('password')} autoComplete="new-password" maxLength={128} textContentType="newPassword"
        returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => kolomUlang.current?.focus()} error={error.password} />
      <Input ref={kolomUlang} label="Ulangi kata sandi" ikon="lock" sandi placeholder="Ketik ulang" value={form.ulang}
        onChangeText={ubah('ulang')} autoComplete="new-password" maxLength={128} textContentType="newPassword"
        returnKeyType="go" onSubmitEditing={daftar} error={error.ulang} />
      <CariKecamatan label="Kecamatan asal (opsional)" ikon="home" labelHapus="Hapus kecamatan asal"
        keterangan="Tempat tinggalmu. Bisa diisi nanti di Edit Profil."
        nilai={form.wilayah} onUbah={ubah('wilayah')} />
      <PesanGagal pesan={error.umum} />
      <Tombol label="Daftar" onPress={daftar} loading={loading} />
      <TautanBawah teks="Sudah punya akun?" aksi="Masuk" onPress={() => navigation.goBack()} />
    </LayarAuth>
  );
}

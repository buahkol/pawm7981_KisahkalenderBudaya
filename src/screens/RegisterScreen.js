import { useState } from 'react';
import { View } from 'react-native';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import Input from '../components/Input';
import Tombol from '../components/Tombol';
import TombolKembali from '../components/TombolKembali';
import { useAuth } from '../context/AuthContext';
import { warna } from '../theme';

const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterScreen() {
  const { register } = useAuth();
  const [form, setForm] = useState({ display_name: '', email: '', password: '', ulang: '' });
  const [error, setError] = useState({});
  const [loading, setLoading] = useState(false);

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
      await register({ display_name: form.display_name.trim(), email: form.email.trim(), password: form.password });
    } catch (err) {
      setError({ umum: err.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layar scroll>
      <TombolKembali label="Masuk" />
      <Teks tebal="extrabold" ukuran={22}>Daftar Akun</Teks>
      <Teks ukuran={13} warna={warna.redup}>Akun baru otomatis menjadi kontributor kisah</Teks>
      <Input label="Nama tampilan" placeholder="Nama kamu" value={form.display_name} onChangeText={ubah('display_name')} error={error.display_name} />
      <Input label="Email" placeholder="nama@email.com" value={form.email} onChangeText={ubah('email')}
        keyboardType="email-address" autoCapitalize="none" error={error.email} />
      <Input label="Kata sandi" placeholder="Minimal 8 karakter" value={form.password} onChangeText={ubah('password')} secureTextEntry error={error.password} />
      <Input label="Ulangi kata sandi" placeholder="Ketik ulang" value={form.ulang} onChangeText={ubah('ulang')} secureTextEntry error={error.ulang}
        returnKeyType="go" onSubmitEditing={daftar} />
      {error.umum ? <Teks tebal="medium" ukuran={12} warna={warna.merah}>{error.umum}</Teks> : null}
      <View style={{ height: 4 }} />
      <Tombol label="Daftar" onPress={daftar} loading={loading} />
    </Layar>
  );
}

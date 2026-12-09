// Masuk: bagian atas navy (logo, nama, fitur) + lembar formulir email & kata sandi.
import { useRef, useState } from 'react';
import Input from '../components/Input';
import Tombol from '../components/Tombol';
import LayarAuth, { PesanGagal, TautanBawah } from '../components/LayarAuth';
import { useAuth } from '../context/AuthContext';

const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState({});
  const [loading, setLoading] = useState(false);
  const kolomSandi = useRef(null);

  // Validasi di sisi app sebelum memanggil API
  function validasi() {
    const e = {};
    if (!POLA_EMAIL.test(email.trim())) e.email = 'Format email belum benar';
    if (password.length < 8) e.password = 'Kata sandi minimal 8 karakter';
    setError(e);
    return Object.keys(e).length === 0;
  }

  async function masuk() {
    if (!validasi()) return;
    setLoading(true);
    try {
      await login(email.trim(), password);
      // Tidak perlu navigate: AppNavigator otomatis pindah ke tab saat token ada
    } catch (err) {
      setError({ umum: err.message });
      setLoading(false);
    }
  }

  return (
    <LayarAuth besar judul="Masuk" subjudul="Simpan kisah favorit, kirim kisahmu, dan pasang acara budaya.">
      <Input label="Email" ikon="mail" placeholder="nama@email.com" value={email} onChangeText={setEmail}
        keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress"
        returnKeyType="next" onSubmitEditing={() => kolomSandi.current?.focus()} submitBehavior="submit"
        error={error.email} />
      <Input ref={kolomSandi} label="Kata sandi" ikon="lock" sandi placeholder="Minimal 8 karakter"
        value={password} onChangeText={setPassword} autoComplete="current-password" textContentType="password" maxLength={128}
        returnKeyType="go" onSubmitEditing={masuk} error={error.password} />
      <PesanGagal pesan={error.umum} />
      <Tombol label="Masuk" onPress={masuk} loading={loading} />
      <TautanBawah teks="Belum punya akun?" aksi="Daftar" onPress={() => navigation.navigate('Register')} />
    </LayarAuth>
  );
}

import { useState } from 'react';
import { View, KeyboardAvoidingView, Platform } from 'react-native';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import Gambar from '../components/Gambar';
import Input from '../components/Input';
import Tombol from '../components/Tombol';
import { useAuth } from '../context/AuthContext';
import { warna } from '../theme';

const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState({});
  const [loading, setLoading] = useState(false);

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
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Layar scroll style={{ alignItems: 'center', paddingTop: 80, gap: 14 }}>
        <Gambar ukuran={96} bulat />
        <Teks tebal="extrabold" ukuran={22} warna={warna.cokelat}>Kisah & Kalender Budaya</Teks>
        <Teks ukuran={13} warna={warna.redup}>Cerita dan acara budaya Bandung Raya</Teks>
        <View style={{ height: 8 }} />
        <View style={{ alignSelf: 'stretch', gap: 14 }}>
          <Input label="Email" placeholder="nama@email.com" value={email} onChangeText={setEmail}
            keyboardType="email-address" autoCapitalize="none" error={error.email} />
          <Input label="Kata sandi" placeholder="Minimal 8 karakter" value={password} onChangeText={setPassword}
            secureTextEntry error={error.password}
            returnKeyType="go" onSubmitEditing={masuk} />
          {error.umum ? <Teks tebal="medium" ukuran={12} warna={warna.merah} style={{ textAlign: 'center' }}>{error.umum}</Teks> : null}
          <Tombol label="Masuk" onPress={masuk} loading={loading} />
          <Tombol label="Daftar akun baru" sekunder onPress={() => navigation.navigate('Register')} />
        </View>
      </Layar>
    </KeyboardAvoidingView>
  );
}

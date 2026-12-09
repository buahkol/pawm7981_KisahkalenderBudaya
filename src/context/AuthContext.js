// ============================================================
// AuthContext: menyimpan status login untuk seluruh aplikasi.
// Layar mana pun bisa memanggil useAuth() untuk tahu siapa user-nya,
// lalu memanggil login(), register(), logout(), updateProfil(), atau gantiKataSandi().
// Token disimpan di AsyncStorage supaya tetap login setelah app ditutup.
// Data user (peran, jumlah terbit) diperbarui dari GET /api/me saat app dibuka dan lewat refreshUser().
// Kalau backend menolak token (401, misal sudah kedaluwarsa), user otomatis keluar.
// ============================================================
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ApiService, { setAuthToken, setOnUnauthorized } from '../services/ApiService';

const KUNCI = 'kkb.auth';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [memuat, setMemuat] = useState(true); // true saat membaca token tersimpan

  const logout = useCallback(async () => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
    await AsyncStorage.removeItem(KUNCI);
  }, []);

  // Ambil data user terbaru dari backend (peran bisa berubah, jumlah kisah terbit bertambah).
  // Kalau gagal karena jaringan, data lama tetap dipakai; kalau 401, ApiService memanggil logout.
  const refreshUser = useCallback(async () => {
    try {
      const terbaru = await ApiService.getMe();
      if (!terbaru) return;
      setUser(terbaru);
      const raw = await AsyncStorage.getItem(KUNCI);
      if (raw) await AsyncStorage.setItem(KUNCI, JSON.stringify({ ...JSON.parse(raw), user: terbaru }));
    } catch {
      // abaikan: offline atau server sibuk
    }
  }, []);

  useEffect(() => {
    setOnUnauthorized(() => { logout(); });
    return () => setOnUnauthorized(null);
  }, [logout]);

  // Saat app dibuka: baca token yang pernah disimpan, lalu cek ke backend apakah masih berlaku
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KUNCI);
        if (raw) {
          const tersimpan = JSON.parse(raw);
          setAuthToken(tersimpan.token);
          setToken(tersimpan.token);
          setUser(tersimpan.user);
          refreshUser();
        }
      } catch {
        // abaikan, user tinggal login ulang
      } finally {
        setMemuat(false);
      }
    })();
  }, [refreshUser]);

  // Simpan perubahan profil ke backend, lalu pakai data user dari balasannya
  async function updateProfil(data) {
    const terbaru = await ApiService.updateProfil(data);
    setUser(terbaru);
    const raw = await AsyncStorage.getItem(KUNCI);
    if (raw) await AsyncStorage.setItem(KUNCI, JSON.stringify({ ...JSON.parse(raw), user: terbaru }));
    return terbaru;
  }

  // Ganti kata sandi: backend mencabut semua sesi lama dan memberi token baru untuk perangkat ini
  async function gantiKataSandi(lama, baru) {
    const hasil = await ApiService.gantiKataSandi(lama, baru);
    if (!hasil?.access_token) return;
    setAuthToken(hasil.access_token);
    setToken(hasil.access_token);
    const raw = await AsyncStorage.getItem(KUNCI);
    if (raw) await AsyncStorage.setItem(KUNCI, JSON.stringify({ ...JSON.parse(raw), token: hasil.access_token }));
  }

  async function simpanSesi(hasil) {
    setAuthToken(hasil.access_token);
    setToken(hasil.access_token);
    setUser(hasil.user);
    await AsyncStorage.setItem(KUNCI, JSON.stringify({ token: hasil.access_token, user: hasil.user }));
  }

  async function login(email, password) {
    const hasil = await ApiService.login(email, password);
    await simpanSesi(hasil);
  }

  async function register(data) {
    const hasil = await ApiService.register(data);
    await simpanSesi(hasil);
  }

  return (
    <AuthContext.Provider value={{ token, user, memuat, login, register, logout, refreshUser, updateProfil, gantiKataSandi }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

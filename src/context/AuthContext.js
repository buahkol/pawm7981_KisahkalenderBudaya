// ============================================================
// AuthContext: menyimpan status login untuk seluruh aplikasi.
// Layar mana pun bisa memanggil useAuth() untuk tahu siapa user-nya,
// lalu memanggil login(), register(), atau logout().
// Token disimpan di AsyncStorage supaya tetap login setelah app ditutup.
// ============================================================
import { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ApiService, { setAuthToken } from '../services/ApiService';

const KUNCI = 'kkb.auth';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [memuat, setMemuat] = useState(true); // true saat membaca token tersimpan

  // Saat app dibuka: baca token yang pernah disimpan
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KUNCI);
        if (raw) {
          const tersimpan = JSON.parse(raw);
          setAuthToken(tersimpan.token);
          setToken(tersimpan.token);
          setUser(tersimpan.user);
        }
      } catch {
        // abaikan, user tinggal login ulang
      } finally {
        setMemuat(false);
      }
    })();
  }, []);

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

  async function logout() {
    setAuthToken(null);
    setToken(null);
    setUser(null);
    await AsyncStorage.removeItem(KUNCI);
  }

  return (
    <AuthContext.Provider value={{ token, user, memuat, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

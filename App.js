// Pintu masuk aplikasi: tahan splash native, muat font, pasang provider, lalu tampilkan navigasi.
// Urutan saat dibuka: splash native (logo di atas navy; di Expo Go berupa ikon app) -> font siap
// -> layar pembuka di dalam app (SplashLayar) sampai sesi login dibaca -> Login atau Beranda.
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { InstrumentSans_600SemiBold, InstrumentSans_700Bold } from '@expo-google-fonts/instrument-sans';
import { AuthProvider } from './src/context/AuthContext';
import AppNavigator from './src/navigation/AppNavigator';
import DialogHost from './src/components/DialogHost';

// Dipanggil di luar komponen (sesuai dokumentasi expo-splash-screen) supaya splash native
// tidak hilang sebelum font siap. Tanpa await.
SplashScreen.preventAutoHideAsync();

export default function App() {
  const [fontSiap, fontGagal] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    InstrumentSans_600SemiBold,
    InstrumentSans_700Bold,
  });
  // Font gagal dimuat (jarang): tetap lanjut dengan font bawaan daripada macet di splash
  const siap = fontSiap || !!fontGagal;

  useEffect(() => {
    if (siap) SplashScreen.hideAsync();
  }, [siap]);

  if (!siap) return null; // splash native masih tampil

  return (
    <SafeAreaProvider>
      <AuthProvider>
        {/* StatusBar gelap sebagai bawaan. Dipasang sebelum navigasi supaya layar yang memasang
            StatusBar terang sendiri (layar pembuka, Login, Daftar) bisa menimpanya. */}
        <StatusBar style="dark" />
        <AppNavigator />
        <DialogHost />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

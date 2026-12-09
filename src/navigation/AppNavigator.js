// ============================================================
// Navigasi aplikasi
//
// Belum login  -> Stack: Login, Register
// Sudah login  -> Tab bawah (4 tab), dan beberapa tab punya Stack sendiri:
//   BerandaTab  : Beranda -> Jelajah (cari & filter) -> DetailKisah -> ProfilPengguna (Euy Points penulis), AcaraSaya -> DetailAcara, FormAcara, PesanSorotan (dari Sorotan)
//   KalenderTab : Kalender -> DetailAcara -> PesanSorotan, FormAcara (kurator: tambah, lainnya: ajukan)
//   KirimTab    : KirimKisah
//   ProfilTab   : Profil -> EditProfil, Tersimpan, KirimanSaya -> RevisiKiriman, AcaraSaya -> DetailAcara, FormAcara,
//                 PesanSorotan, AntreanKurasi -> TinjauKiriman, AntreanAcara, AntreanSorotan (kurator)
// Beranda membuka acara Sorotan dan "Pasang acaramu" di stack-nya sendiri, supaya Kembali ke Beranda.
// ============================================================
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import { warna } from '../theme';
import TabBarPil from './TabBarPil';
import SplashLayar from '../components/SplashLayar';

import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import BerandaScreen from '../screens/BerandaScreen';
import JelajahScreen from '../screens/JelajahScreen';
import DetailKisahScreen from '../screens/DetailKisahScreen';
import KalenderScreen from '../screens/KalenderScreen';
import DetailAcaraScreen from '../screens/DetailAcaraScreen';
import KirimKisahScreen from '../screens/KirimKisahScreen';
import ProfilScreen from '../screens/ProfilScreen';
import EditProfilScreen from '../screens/EditProfilScreen';
import TersimpanScreen from '../screens/TersimpanScreen';
import KirimanSayaScreen from '../screens/KirimanSayaScreen';
import AntreanKurasiScreen from '../screens/AntreanKurasiScreen';
import TinjauKirimanScreen from '../screens/TinjauKirimanScreen';
import FormAcaraScreen from '../screens/FormAcaraScreen';
import AcaraSayaScreen from '../screens/AcaraSayaScreen';
import AntreanAcaraScreen from '../screens/AntreanAcaraScreen';
import PesanSorotanScreen from '../screens/PesanSorotanScreen';
import AntreanSorotanScreen from '../screens/AntreanSorotanScreen';
import ProfilPenggunaScreen from '../screens/ProfilPenggunaScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const tanpaHeader = { headerShown: false };

function BerandaStack() {
  return (
    <Stack.Navigator screenOptions={tanpaHeader}>
      <Stack.Screen name="Beranda" component={BerandaScreen} />
      <Stack.Screen name="Jelajah" component={JelajahScreen} />
      <Stack.Screen name="DetailKisah" component={DetailKisahScreen} />
      <Stack.Screen name="ProfilPengguna" component={ProfilPenggunaScreen} />
      {/* Sorotan membuka layar ini dari Beranda, jadi Kembali kembali ke Beranda */}
      <Stack.Screen name="AcaraSaya" component={AcaraSayaScreen} />
      <Stack.Screen name="DetailAcara" component={DetailAcaraScreen} />
      <Stack.Screen name="FormAcara" component={FormAcaraScreen} />
      <Stack.Screen name="PesanSorotan" component={PesanSorotanScreen} />
    </Stack.Navigator>
  );
}

function KalenderStack() {
  return (
    <Stack.Navigator screenOptions={tanpaHeader}>
      <Stack.Screen name="Kalender" component={KalenderScreen} />
      <Stack.Screen name="DetailAcara" component={DetailAcaraScreen} />
      <Stack.Screen name="FormAcara" component={FormAcaraScreen} />
      <Stack.Screen name="PesanSorotan" component={PesanSorotanScreen} />
    </Stack.Navigator>
  );
}

function ProfilStack() {
  return (
    <Stack.Navigator screenOptions={tanpaHeader}>
      <Stack.Screen name="Profil" component={ProfilScreen} />
      <Stack.Screen name="EditProfil" component={EditProfilScreen} />
      <Stack.Screen name="Tersimpan" component={TersimpanScreen} />
      <Stack.Screen name="KirimanSaya" component={KirimanSayaScreen} />
      <Stack.Screen name="RevisiKiriman" component={KirimKisahScreen} />
      <Stack.Screen name="AntreanKurasi" component={AntreanKurasiScreen} />
      <Stack.Screen name="TinjauKiriman" component={TinjauKirimanScreen} />
      <Stack.Screen name="FormAcara" component={FormAcaraScreen} />
      <Stack.Screen name="AcaraSaya" component={AcaraSayaScreen} />
      <Stack.Screen name="AntreanAcara" component={AntreanAcaraScreen} />
      <Stack.Screen name="DetailAcara" component={DetailAcaraScreen} />
      <Stack.Screen name="PesanSorotan" component={PesanSorotanScreen} />
      <Stack.Screen name="AntreanSorotan" component={AntreanSorotanScreen} />
    </Stack.Navigator>
  );
}

const IKON_TAB = { BerandaTab: 'home', KalenderTab: 'calendar', KirimTab: 'edit-3', ProfilTab: 'user' };

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <TabBarPil {...props} ikon={IKON_TAB} />}
    >
      <Tab.Screen name="BerandaTab" component={BerandaStack} options={{ title: 'Beranda' }} />
      <Tab.Screen name="KalenderTab" component={KalenderStack} options={{ title: 'Kalender' }} />
      <Tab.Screen name="KirimTab" component={KirimKisahScreen} options={{ title: 'Tulis' }} />
      <Tab.Screen name="ProfilTab" component={ProfilStack} options={{ title: 'Profil' }} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { token, memuat } = useAuth();
  // Layar pembuka tampil di atas navigasi sampai sesi login selesai dibaca, lalu memudar
  const [pembukaSelesai, setPembukaSelesai] = useState(false);
  const selesaiPembuka = useCallback(() => setPembukaSelesai(true), []);

  return (
    <View style={{ flex: 1, backgroundColor: warna.navy }}>
      {!memuat && (
        <NavigationContainer>
          <Stack.Navigator screenOptions={tanpaHeader}>
            {token ? (
              <Stack.Screen name="Main" component={MainTabs} />
            ) : (
              <>
                <Stack.Screen name="Login" component={LoginScreen} />
                <Stack.Screen name="Register" component={RegisterScreen} />
              </>
            )}
          </Stack.Navigator>
        </NavigationContainer>
      )}
      {!pembukaSelesai && <SplashLayar siap={!memuat} onSelesai={selesaiPembuka} />}
    </View>
  );
}

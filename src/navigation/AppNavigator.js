// ============================================================
// Navigasi aplikasi
//
// Belum login  -> Stack: Login, Register
// Sudah login  -> Tab bawah (4 tab), dan beberapa tab punya Stack sendiri:
//   BerandaTab  : Beranda -> DetailKisah, AcaraSaya -> DetailAcara, FormAcara, PesanSorotan (dari Sorotan)
//   KalenderTab : Kalender -> DetailAcara -> PesanSorotan, FormAcara (kurator: tambah, lainnya: ajukan)
//   KirimTab    : KirimKisah (label tab "Tulis", sesuai PRD/DDD)
//   ProfilTab   : Profil -> Tersimpan, KirimanSaya -> RevisiKiriman, AcaraSaya -> DetailAcara, FormAcara,
//                 PesanSorotan, AntreanKurasi -> TinjauKiriman, AntreanAcara, AntreanSorotan (kurator)
// Beranda membuka acara Sorotan dan "Pasang acaramu" di stack-nya sendiri, supaya Kembali ke Beranda.
// ============================================================
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { font, m3 } from '../theme';
import useUkuranNavbar from '../hooks/useUkuranNavbar';

import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import BerandaScreen from '../screens/BerandaScreen';
import DetailKisahScreen from '../screens/DetailKisahScreen';
import KalenderScreen from '../screens/KalenderScreen';
import DetailAcaraScreen from '../screens/DetailAcaraScreen';
import KirimKisahScreen from '../screens/KirimKisahScreen';
import ProfilScreen from '../screens/ProfilScreen';
import TersimpanScreen from '../screens/TersimpanScreen';
import KirimanSayaScreen from '../screens/KirimanSayaScreen';
import AntreanKurasiScreen from '../screens/AntreanKurasiScreen';
import TinjauKirimanScreen from '../screens/TinjauKirimanScreen';
import FormAcaraScreen from '../screens/FormAcaraScreen';
import AcaraSayaScreen from '../screens/AcaraSayaScreen';
import AntreanAcaraScreen from '../screens/AntreanAcaraScreen';
import PesanSorotanScreen from '../screens/PesanSorotanScreen';
import AntreanSorotanScreen from '../screens/AntreanSorotanScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const tanpaHeader = { headerShown: false, contentStyle: { backgroundColor: 'transparent' } };
// Latar kaca dipasang per layar (Layar), jadi latar navigator dibuat transparan
const temaTransparan = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: 'transparent' } };

function BerandaStack() {
  return (
    <Stack.Navigator screenOptions={tanpaHeader}>
      <Stack.Screen name="Beranda" component={BerandaScreen} />
      <Stack.Screen name="DetailKisah" component={DetailKisahScreen} />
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
  const nav = useUkuranNavbar();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        sceneStyle: { backgroundColor: 'transparent' },
        tabBarActiveTintColor: m3.warna.onSurface,
        tabBarInactiveTintColor: m3.warna.onSurfaceVariant,
        tabBarLabelStyle: { fontFamily: font.semibold, fontSize: 12 },
        // Navbar padat (tidak tembus pandang), lebar & lengkungnya mengikuti perangkat
        tabBarStyle: {
          // pakai start/end, bukan left/right: style bawaan tab bar memasang start: 0, end: 0
          // dan di React Native start/end selalu mengalahkan left/right
          position: 'absolute', start: nav.kiri, end: nav.kiri, bottom: nav.bawah,
          height: nav.tinggi, borderRadius: nav.radius, paddingTop: 6, paddingBottom: 6,
          backgroundColor: m3.warna.surfaceContainerLowest,
          borderTopWidth: 1, borderWidth: 1, borderColor: m3.warna.outlineVariant,
          ...m3.elevasi[3],
        },
        tabBarIcon: ({ focused }) => (
          <View style={{ width: 64, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
            backgroundColor: focused ? m3.warna.secondaryContainer : 'transparent' }}>
            <Feather name={IKON_TAB[route.name]} size={22}
              color={focused ? m3.warna.onSecondaryContainer : m3.warna.onSurfaceVariant} />
          </View>
        ),
      })}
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

  if (memuat) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: m3.warna.surface }}>
        <ActivityIndicator size="large" color={m3.warna.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={temaTransparan}>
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
  );
}

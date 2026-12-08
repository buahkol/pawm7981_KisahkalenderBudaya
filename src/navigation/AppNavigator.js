// ============================================================
// Navigasi aplikasi
//
// Belum login  -> Stack: Login, Register
// Sudah login  -> Tab bawah (4 tab), dan beberapa tab punya Stack sendiri:
//   BerandaTab  : Beranda -> DetailKisah, AcaraSaya -> DetailAcara, FormAcara, PesanSorotan (dari Sorotan)
//   KalenderTab : Kalender -> DetailAcara -> PesanSorotan, FormAcara (kurator: tambah, lainnya: ajukan)
//   KirimTab    : KirimKisah
//   ProfilTab   : Profil -> Tersimpan, KirimanSaya -> RevisiKiriman, AcaraSaya -> DetailAcara, FormAcara,
//                 PesanSorotan, AntreanKurasi -> TinjauKiriman, AntreanAcara, AntreanSorotan (kurator)
// Beranda membuka acara Sorotan dan "Pasang acaramu" di stack-nya sendiri, supaya Kembali ke Beranda.
// ============================================================
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { BlurView } from 'expo-blur';
import LatarKaca from '../components/LatarKaca';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { font, m3 } from '../theme';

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
// Latar dipasang sekali di LatarKaca, jadi layar dan navigator dibuat transparan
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
  return (
    <Tab.Navigator
      screenOptions={({ route, navigation }) => ({
        headerShown: false,
        // Scene tab yang tidak aktif tetap dirender di belakang. Karena latar layar transparan (latar ada di
        // LatarKaca), scene itu harus disembunyikan, kalau tidak isinya menumpuk di layar aktif.
        sceneStyle: { backgroundColor: 'transparent', opacity: navigation.isFocused() ? 1 : 0 },
        tabBarActiveTintColor: m3.warna.onSurface,
        tabBarInactiveTintColor: m3.warna.onSurfaceVariant,
        tabBarLabelStyle: { fontFamily: font.semibold, fontSize: 12 },
        tabBarBackground: () => (
          <View style={{ flex: 1, borderRadius: 32, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.95)' }}>
            <BlurView intensity={100} tint="light" style={{ flex: 1 }} />
            <View style={{ ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,252,246,0.82)' }} />
          </View>
        ),
        tabBarStyle: { position: 'absolute', left: 16, right: 16, bottom: 12, height: 68, borderRadius: 32, borderTopWidth: 0, backgroundColor: 'transparent', elevation: 0, paddingTop: 6, paddingBottom: 6 },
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
      <Tab.Screen name="KirimTab" component={KirimKisahScreen} options={{ title: 'Kirim' }} />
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
    <LatarKaca>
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
    </LatarKaca>
  );
}

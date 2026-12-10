// Pembungkus layar berisi kolom isian supaya kolom yang sedang diketik tidak tertutup keyboard.
// Android (selalu edge-to-edge sejak SDK 54): jendela tidak lagi mengecil saat keyboard muncul,
//   jadi KeyboardAvoidingView menambah padding setinggi keyboard. ScrollView di dalamnya ikut
//   memendek dan Android otomatis menggulir kolom yang fokus ke atas keyboard.
// iOS: ScrollView memakai automaticallyAdjustKeyboardInsets (lihat propsScrollKeyboard), jadi di
//   sini tidak perlu padding tambahan.
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';

export const propsScrollKeyboard = {
  keyboardShouldPersistTaps: 'handled',
  automaticallyAdjustKeyboardInsets: true,
  keyboardDismissMode: Platform.OS === 'ios' ? 'interactive' : 'none',
};

export default function HindariKeyboard({ children, style }) {
  return (
    <KeyboardAvoidingView style={[styles.penuh, style]} behavior={Platform.OS === 'android' ? 'padding' : undefined}>
      {children}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({ penuh: { flex: 1 } });

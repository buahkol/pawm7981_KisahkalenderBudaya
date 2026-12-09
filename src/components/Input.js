// Kolom isian dengan label, ikon opsional, dan pesan error validasi.
// sandi: kolom kata sandi dengan tombol mata untuk menampilkan/menyembunyikan isinya.
import { useState } from 'react';
import { View, TextInput, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Teks from './Teks';
import { warna, font } from '../theme';

export default function Input({ label, error, ikon, multiline = false, sandi = false, style, onFocus, onBlur, ...props }) {
  const [lihat, setLihat] = useState(false);
  const [fokus, setFokus] = useState(false);
  return (
    <View style={[{ gap: 6 }, style]}>
      {label ? <Teks tebal="semibold" ukuran={12}>{label}</Teks> : null}
      <View style={[styles.kotak, multiline && styles.tinggi, fokus && styles.kotakFokus, error && styles.kotakError]}>
        {ikon && <Feather name={ikon} size={18} color={fokus ? warna.primer : warna.redup} />}
        <TextInput
          placeholderTextColor="#8B919F"
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[styles.input, multiline && { height: '100%' }]}
          secureTextEntry={sandi && !lihat}
          autoCapitalize={sandi ? 'none' : undefined}
          onFocus={(e) => { setFokus(true); onFocus?.(e); }}
          onBlur={(e) => { setFokus(false); onBlur?.(e); }}
          accessibilityLabel={label}
          {...props}
        />
        {sandi && (
          <Pressable onPress={() => setLihat((v) => !v)} hitSlop={10} accessibilityRole="button"
            accessibilityLabel={lihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}>
            <Feather name={lihat ? 'eye-off' : 'eye'} size={18} color={warna.redup} />
          </Pressable>
        )}
      </View>
      {error ? <Teks tebal="medium" ukuran={11} warna={warna.merah}>{error}</Teks> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  kotak: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: warna.putih,
    borderRadius: 16, paddingHorizontal: 14, borderWidth: 1, borderColor: warna.garis,
  },
  tinggi: { height: 140, borderRadius: 16, alignItems: 'flex-start', paddingVertical: 10 },
  kotakFokus: { borderColor: warna.primer, borderWidth: 1.5 },
  kotakError: { borderColor: warna.merah },
  input: { flex: 1, paddingVertical: 12, fontFamily: font.regular, fontSize: 14, color: warna.gelap },
});

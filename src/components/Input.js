// Kolom isian M3 (outlined): garis 1dp, menebal 2dp berwarna utama saat fokus, merah saat error.
import { useState } from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Teks from './Teks';
import { m3, font } from '../theme';

const c = m3.warna;

export default function Input({ label, error, ikon, multiline = false, style, onFocus, onBlur, ...props }) {
  const [fokus, setFokus] = useState(false);
  const warnaGaris = error ? c.error : fokus ? c.primary : c.outline;
  return (
    <View style={[{ gap: 6 }, style]}>
      {label ? <Teks gaya="labelMedium" warna={error ? c.error : fokus ? c.primary : c.onSurfaceVariant}>{label}</Teks> : null}
      <View style={[styles.kotak, multiline && styles.tinggi,
        { borderColor: warnaGaris, borderWidth: fokus || error ? 2 : 1 }]}>
        {ikon && <Feather name={ikon} size={18} color={c.onSurfaceVariant} />}
        <TextInput
          placeholderTextColor={c.outline}
          selectionColor={c.primary}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[styles.input, multiline && { height: '100%' }]}
          onFocus={(e) => { setFokus(true); onFocus?.(e); }}
          onBlur={(e) => { setFokus(false); onBlur?.(e); }}
          {...props}
        />
      </View>
      {error ? (
        <View style={styles.pesan}>
          <Feather name="alert-circle" size={13} color={c.error} />
          <Teks gaya="bodySmall" warna={c.error}>{error}</Teks>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  kotak: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surfaceContainerLowest,
    borderRadius: m3.bentuk.md, paddingHorizontal: 16, minHeight: 52,
  },
  tinggi: { height: 140, alignItems: 'flex-start', paddingVertical: 10 },
  input: { flex: 1, paddingVertical: 12, fontFamily: font.regular, fontSize: 16, color: c.onSurface, outlineStyle: 'none' },
  pesan: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 4 },
});

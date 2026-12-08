import { View } from 'react-native';
import Teks from './Teks';
import { m3 } from '../theme';

const c = m3.warna;

export default function LabelJenis({ jenis }) {
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: c.primaryContainer, borderRadius: m3.bentuk.sm, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Teks gaya="labelSmall" warna={c.onPrimaryContainer} style={{ letterSpacing: 0.5 }}>{(jenis || '').toUpperCase()}</Teks>
    </View>
  );
}

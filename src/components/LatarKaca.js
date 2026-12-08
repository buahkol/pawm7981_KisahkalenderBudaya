// Latar berwarna di belakang seluruh app. Bentuknya sengaja bertepi tajam (tidak dikaburkan):
// kartu kaca yang lewat di atas tepi itu memperlihatkan blur-nya.
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { m3 } from '../theme';

const bentuk = (gaya) => <View pointerEvents="none" style={[styles.bentuk, gaya]} />;

export default function LatarKaca({ children }) {
  return (
    <View style={{ flex: 1, backgroundColor: m3.warna.surface }}>
      <LinearGradient colors={['#C9D3F4', '#F1E9DB', '#EFD7A0']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill} />
      {bentuk({ top: 330, left: '50%', marginLeft: 120, width: 280, height: 280, borderRadius: 140, backgroundColor: '#5B70B8' })}
      {bentuk({ top: 420, left: '50%', marginLeft: -330, width: 240, height: 240, borderRadius: 120, backgroundColor: '#E3AE3A' })}
      {bentuk({ top: 520, left: '50%', marginLeft: 40, width: 220, height: 220, borderRadius: 40, backgroundColor: '#B9824A', transform: [{ rotate: '18deg' }] })}
      {bentuk({ top: 760, left: '50%', marginLeft: -220, width: 280, height: 280, borderRadius: 140, backgroundColor: '#5B70B8' })}
      {bentuk({ top: 1000, left: '50%', marginLeft: 20, width: 260, height: 260, borderRadius: 130, backgroundColor: '#E3AE3A' })}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ bentuk: { position: 'absolute' } });

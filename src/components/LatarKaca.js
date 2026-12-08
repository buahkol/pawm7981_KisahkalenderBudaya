// Latar berwarna di belakang seluruh app: gradasi + bola warna yang dikaburkan.
// Kartu kaca memantulkan warna ini; tanpa latar yang berwarna, efek kaca tidak terlihat.
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { m3 } from '../theme';

export default function LatarKaca({ children }) {
  return (
    <View style={{ flex: 1, backgroundColor: m3.warna.surface }}>
      <LinearGradient colors={['#B9C5F0', '#EDE6DA', '#E8C77E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={[styles.bola, { top: -60, left: '50%', marginLeft: 30, width: 340, height: 340, backgroundColor: 'rgba(47,62,107,0.45)' }]} />
      <View pointerEvents="none" style={[styles.bola, { top: 300, left: '50%', marginLeft: -330, width: 320, height: 320, backgroundColor: 'rgba(201,150,43,0.55)' }]} />
      <View pointerEvents="none" style={[styles.bola, { bottom: -80, left: '50%', marginLeft: -90, width: 340, height: 340, backgroundColor: 'rgba(138,90,43,0.40)' }]} />
      <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} pointerEvents="none" />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ bola: { position: 'absolute', borderRadius: 999 } });

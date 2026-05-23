import { View, Text, StyleSheet } from 'react-native';

export default function HourlyCard({ item }) {
  const hour = item.time.substring(11, 16);
  const hasRain = item.precip > 0;

  return (
    <View style={styles.card}>
      <Text style={styles.time}>{hour}</Text>
      <Text style={styles.temp}>{item.temp}°</Text>
      <Text style={[styles.precip, hasRain && styles.precipActive]}>
        💧 {item.precipProb}%
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    marginRight: 8,
    minWidth: 60,
    borderWidth: 1,
    borderColor: '#e8eaf6',
  },
  time: { fontSize: 12, color: '#7986cb', marginBottom: 6 },
  temp: { fontSize: 18, fontWeight: '600', color: '#1a237e', marginBottom: 6 },
  precip: { fontSize: 11, color: '#bbb' },
  precipActive: { color: '#1976d2' },
});

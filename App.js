import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import * as Location from 'expo-location';
import HourlyCard from './components/HourlyCard';

const API_URL = 'https://api.open-meteo.com/v1/forecast';

function buildUrl(lat, lon) {
  return (
    `${API_URL}?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,wind_speed_10m,precipitation,weathercode` +
    `&hourly=temperature_2m,precipitation_probability,precipitation` +
    `&forecast_days=2&timezone=auto`
  );
}

function weatherDescription(code) {
  if (code === 0) return 'Bezchmurnie';
  if (code <= 3) return 'Częściowe zachmurzenie';
  if (code <= 48) return 'Mgła';
  if (code <= 57) return 'Mżawka';
  if (code <= 67) return 'Deszcz';
  if (code <= 77) return 'Śnieg';
  if (code <= 82) return 'Przelotne opady';
  if (code <= 99) return 'Burza';
  return 'Nieznane';
}

export default function App() {
  const [location, setLocation] = useState(null);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchWeather = useCallback(async (lat, lon) => {
    const response = await fetch(buildUrl(lat, lon));
    if (!response.ok) throw new Error(`Błąd serwera: ${response.status}`);
    const data = await response.json();
    setWeather(data);
    setLastUpdated(new Date().toLocaleTimeString('pl-PL'));
  }, []);

  const loadWeather = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setPermissionDenied(true);
        return;
      }
      setPermissionDenied(false);
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setLocation(loc.coords);
      await fetchWeather(loc.coords.latitude, loc.coords.longitude);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [fetchWeather]);

  useEffect(() => {
    loadWeather();
  }, []);

  const hourly24 = weather
    ? weather.hourly.time.slice(0, 24).map((time, i) => ({
        time,
        temp: weather.hourly.temperature_2m[i],
        precip: weather.hourly.precipitation[i],
        precipProb: weather.hourly.precipitation_probability[i],
      }))
    : [];

  if (permissionDenied) {
    return (
      <SafeAreaView style={[styles.safe, styles.centered]}>
        <Text style={styles.deniedIcon}>📍</Text>
        <Text style={styles.deniedTitle}>Brak dostępu do lokalizacji</Text>
        <Text style={styles.deniedSub}>
          Zezwól aplikacji na dostęp do GPS w ustawieniach telefonu.
        </Text>
        <Pressable style={styles.retryBtn} onPress={loadWeather}>
          <Text style={styles.retryText}>Spróbuj ponownie</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Pogoda</Text>
          {location && (
            <Text style={styles.headerSub}>
              {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
            </Text>
          )}
        </View>
        <Pressable onPress={loadWeather} style={styles.refreshBtn} disabled={loading}>
          <Text style={styles.refreshText}>{loading ? '…' : '↻'}</Text>
        </Pressable>
      </View>

      {loading && (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#3949ab" />
          <Text style={styles.loadingText}>Pobieranie danych…</Text>
        </View>
      )}

      {error && !loading && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable onPress={loadWeather} style={styles.retryBtn}>
            <Text style={styles.retryText}>Spróbuj ponownie</Text>
          </Pressable>
        </View>
      )}

      {weather && !loading && (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.currentCard}>
            <Text style={styles.weatherDesc}>
              {weatherDescription(weather.current.weathercode)}
            </Text>
            <Text style={styles.tempBig}>{weather.current.temperature_2m}°C</Text>
            <View style={styles.currentRow}>
              <View style={styles.currentItem}>
                <Text style={styles.currentLabel}>Wiatr</Text>
                <Text style={styles.currentValue}>
                  {weather.current.wind_speed_10m} km/h
                </Text>
              </View>
              <View style={styles.currentItem}>
                <Text style={styles.currentLabel}>Opad</Text>
                <Text style={styles.currentValue}>
                  {weather.current.precipitation} mm
                </Text>
              </View>
            </View>
            {lastUpdated && (
              <Text style={styles.updated}>Aktualizacja: {lastUpdated}</Text>
            )}
          </View>

          <Text style={styles.sectionTitle}>Prognoza godzinowa (24h)</Text>
          <FlatList
            horizontal
            data={hourly24}
            keyExtractor={item => item.time}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.hourlyList}
            renderItem={({ item }) => <HourlyCard item={item} />}
          />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f0f4ff' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  header: {
    backgroundColor: '#3949ab',
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#fff' },
  headerSub: { fontSize: 12, color: '#9fa8da', marginTop: 2 },
  refreshBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshText: { fontSize: 22, color: '#fff' },
  scroll: { padding: 16 },
  currentCard: {
    backgroundColor: '#3949ab',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
  },
  weatherDesc: { fontSize: 16, color: '#c5cae9', marginBottom: 4 },
  tempBig: { fontSize: 72, fontWeight: '200', color: '#fff', lineHeight: 80 },
  currentRow: { flexDirection: 'row', gap: 32, marginTop: 16 },
  currentItem: { alignItems: 'center' },
  currentLabel: { fontSize: 12, color: '#9fa8da' },
  currentValue: { fontSize: 18, fontWeight: '600', color: '#fff', marginTop: 2 },
  updated: { fontSize: 11, color: '#7986cb', marginTop: 12 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#1a237e', marginBottom: 10 },
  hourlyList: { paddingBottom: 8 },
  loadingText: { color: '#3949ab', marginTop: 12, fontSize: 15 },
  errorBox: {
    margin: 16,
    backgroundColor: '#ffebee',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  errorText: { color: '#c62828', fontSize: 14, marginBottom: 12, textAlign: 'center' },
  retryBtn: {
    backgroundColor: '#3949ab',
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  retryText: { color: '#fff', fontWeight: '600' },
  deniedIcon: { fontSize: 48, marginBottom: 16 },
  deniedTitle: { fontSize: 20, fontWeight: '700', color: '#1a237e', marginBottom: 8 },
  deniedSub: {
    fontSize: 14,
    color: '#555',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
});

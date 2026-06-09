import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator } from 'react-native';
import { initDatabase } from '../database/db';
import { AuthProvider } from '../hooks/useAuth';

export default function RootLayout() {
  const [dbPronto, setDbPronto] = useState(false);

  useEffect(() => {
    initDatabase()
      .then(() => setDbPronto(true))
      .catch(() => setDbPronto(true));
  }, []);

  if (!dbPronto) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#0066CC" />
      </View>
    );
  }

  return (
    <AuthProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }} />
    </AuthProvider>
  );
}
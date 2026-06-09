import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, KeyboardAvoidingView, Platform, Image,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../hooks/useAuth';

export default function LoginScreen() {
  const { login, carregando } = useAuth();
  const [email, setEmail] = useState('admin@empresa.com');
  const [senha, setSenha] = useState('123456');

  async function handleLogin() {
    if (!email.trim() || !senha.trim()) {
      Alert.alert('Atenção', 'Preencha email e senha.');
      return;
    }
    const result = await login(email.trim(), senha.trim());
    if (result.sucesso) {
      router.replace('/(tabs)/inventario');
    } else {
      Alert.alert('Erro', result.erro);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.card}>
        <Text style={styles.logo}>📦</Text>
        <Text style={styles.titulo}>Controle de Estoque</Text>
        <Text style={styles.subtitulo}>Faça login para continuar</Text>

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholder="seu@email.com"
          placeholderTextColor="#aaa"
          testID="input-email"
        />

        <Text style={styles.label}>Senha</Text>
        <TextInput
          style={styles.input}
          value={senha}
          onChangeText={setSenha}
          secureTextEntry
          placeholder="••••••"
          placeholderTextColor="#aaa"
          testID="input-senha"
        />

        <TouchableOpacity
          style={[styles.botao, carregando && styles.botaoDesabilitado]}
          onPress={handleLogin}
          disabled={carregando}
          testID="botao-login"
        >
          <Text style={styles.botaoTexto}>
            {carregando ? 'Entrando...' : 'Entrar'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.dica}>
          Demo: admin@empresa.com / 123456
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0066CC', justifyContent: 'center', padding: 24 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 28, elevation: 4 },
  logo: { fontSize: 48, textAlign: 'center', marginBottom: 8 },
  titulo: { fontSize: 22, fontWeight: 'bold', textAlign: 'center', color: '#1a1a1a' },
  subtitulo: { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 24 },
  label: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 4 },
  input: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    padding: 12, fontSize: 15, marginBottom: 16, color: '#111',
  },
  botao: {
    backgroundColor: '#0066CC', borderRadius: 8,
    padding: 14, alignItems: 'center', marginTop: 8,
  },
  botaoDesabilitado: { opacity: 0.6 },
  botaoTexto: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  dica: { fontSize: 12, color: '#aaa', textAlign: 'center', marginTop: 16 },
});
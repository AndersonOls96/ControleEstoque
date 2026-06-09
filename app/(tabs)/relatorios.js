import { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  getEstoqueResumo, getMovimentacoesResumo,
  getProdutosAbaixoMinimo, sincronizarComServidor,
} from '../../database/db';
import { useAuth } from '../../hooks/useAuth';

export default function RelatoriosScreen() {
  const { usuario } = useAuth();
  const [resumo, setResumo] = useState(null);
  const [abaixoMinimo, setAbaixoMinimo] = useState([]);
  const [movResumo, setMovResumo] = useState([]);
  const [sincronizando, setSincronizando] = useState(false);
  const [msgSync, setMsgSync] = useState('');

  useFocusEffect(
    useCallback(() => {
      setResumo(getEstoqueResumo());
      setAbaixoMinimo(getProdutosAbaixoMinimo());
      setMovResumo(getMovimentacoesResumo());
    }, [])
  );

  async function handleSync() {
    setSincronizando(true);
    setMsgSync('');
    const resultado = await sincronizarComServidor(usuario?.id);
    setSincronizando(false);

    // ⚠️ DEFEITO 5: mesmo quando success=true, sincronizado=false → dados não atualizados
    if (resultado.success) {
      setMsgSync('✅ ' + resultado.mensagem + (resultado.sincronizado ? '' : ' (Defeito 5: dados não atualizados)'));
    } else {
      setMsgSync('❌ Erro: ' + resultado.erro);
    }
    // UI não recarrega os dados após sync — defeito intencional
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.titulo}>Resumo do Estoque</Text>

      {resumo && (
        <View style={styles.kpiRow}>
          <View style={[styles.kpi, { backgroundColor: '#e3f2fd' }]}>
            <Text style={styles.kpiValor}>{resumo.total_produtos}</Text>
            <Text style={styles.kpiLabel}>Total Produtos</Text>
          </View>
          <View style={[styles.kpi, { backgroundColor: '#ffebee' }]}>
            <Text style={[styles.kpiValor, { color: '#e53935' }]}>{resumo.sem_estoque}</Text>
            <Text style={styles.kpiLabel}>Sem Estoque</Text>
          </View>
          <View style={[styles.kpi, { backgroundColor: '#fff8e1' }]}>
            <Text style={[styles.kpiValor, { color: '#f57f17' }]}>{resumo.estoque_baixo}</Text>
            <Text style={styles.kpiLabel}>Estoque Baixo</Text>
          </View>
        </View>
      )}

      {resumo && (
        <View style={styles.valorTotal}>
          <Text style={styles.valorTotalLabel}>Valor Total em Estoque</Text>
          <Text style={styles.valorTotalValor}>
            R$ {parseFloat(resumo.valor_total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </Text>
        </View>
      )}

      <Text style={styles.secao}>Produtos Abaixo do Mínimo</Text>
      {abaixoMinimo.length === 0 ? (
        <Text style={styles.vazio}>Todos os produtos estão com estoque adequado.</Text>
      ) : (
        abaixoMinimo.map((p) => (
          <View key={p.id} style={styles.alertaItem}>
            <Ionicons name="warning-outline" size={18} color="#fb8c00" style={{ marginRight: 8 }} />
            <View>
              <Text style={styles.alertaNome}>{p.nome}</Text>
              <Text style={styles.alertaDetalhe}>
                Atual: {p.quantidade} | Mínimo: {p.quantidade_minima}
                {p.quantidade < 0 ? ' ⚠️ NEGATIVO' : ''}
              </Text>
            </View>
          </View>
        ))
      )}

      <Text style={styles.secao}>Movimentações por Mês</Text>
      {movResumo.map((m, i) => (
        <View key={i} style={styles.movResumoItem}>
          <Text style={styles.movResumoMes}>{m.mes}</Text>
          <Text style={[styles.movResumoTipo, { color: m.tipo === 'entrada' ? '#43a047' : '#e53935' }]}>
            {m.tipo.toUpperCase()}: {m.total_quantidade} un ({m.total_movimentacoes}x)
          </Text>
        </View>
      ))}

      <Text style={styles.secao}>Sincronização</Text>
      <TouchableOpacity
        style={[styles.btnSync, sincronizando && styles.btnSyncDisabled]}
        onPress={handleSync}
        disabled={sincronizando}
        testID="btn-sincronizar"
      >
        {sincronizando
          ? <ActivityIndicator color="#fff" />
          : <Text style={{ color: '#fff', fontWeight: 'bold' }}>🔄 Sincronizar com Servidor</Text>
        }
      </TouchableOpacity>
      {msgSync ? <Text style={styles.msgSync}>{msgSync}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  titulo: { fontSize: 18, fontWeight: 'bold', marginBottom: 16, color: '#1a1a1a' },
  secao: { fontSize: 15, fontWeight: 'bold', color: '#1a1a1a', marginTop: 20, marginBottom: 10 },
  kpiRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  kpi: { flex: 1, borderRadius: 10, padding: 14, alignItems: 'center' },
  kpiValor: { fontSize: 28, fontWeight: 'bold', color: '#0d47a1' },
  kpiLabel: { fontSize: 11, color: '#555', marginTop: 2, textAlign: 'center' },
  valorTotal: { backgroundColor: '#fff', borderRadius: 10, padding: 16, elevation: 1, marginBottom: 8 },
  valorTotalLabel: { fontSize: 13, color: '#666' },
  valorTotalValor: { fontSize: 22, fontWeight: 'bold', color: '#0066CC', marginTop: 4 },
  alertaItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff3e0', borderRadius: 8, padding: 12, marginBottom: 8 },
  alertaNome: { fontSize: 14, fontWeight: '600', color: '#e65100' },
  alertaDetalhe: { fontSize: 12, color: '#bf360c', marginTop: 2 },
  vazio: { color: '#aaa', textAlign: 'center', paddingVertical: 12 },
  movResumoItem: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#fff', borderRadius: 8, padding: 12, marginBottom: 6 },
  movResumoMes: { fontSize: 13, color: '#444', fontWeight: '600' },
  movResumoTipo: { fontSize: 13, fontWeight: '500' },
  btnSync: { backgroundColor: '#0066CC', borderRadius: 10, padding: 14, alignItems: 'center', marginBottom: 10 },
  btnSyncDisabled: { opacity: 0.6 },
  msgSync: { textAlign: 'center', fontSize: 13, color: '#444', paddingBottom: 8 },
});
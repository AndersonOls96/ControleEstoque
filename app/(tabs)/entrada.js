import { useState, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, FlatList, ScrollView,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { getAllProdutos, registrarEntrada, getMovimentacoes } from '../../database/db';
import { useAuth } from '../../hooks/useAuth';

export default function EntradaScreen() {
  const { usuario } = useAuth();
  const [produtos, setProdutos] = useState([]);
  const [movimentacoes, setMovimentacoes] = useState([]);
  const [produtoSelecionado, setProdutoSelecionado] = useState(null);
  const [quantidade, setQuantidade] = useState('');
  const [observacao, setObservacao] = useState('');
  const [semUsuario, setSemUsuario] = useState(false); // toggle para simular defeito 1

  useFocusEffect(
    useCallback(() => {
      setProdutos(getAllProdutos());
      setMovimentacoes(getMovimentacoes());
    }, [])
  );

  function handleEntrada() {
    if (!produtoSelecionado) { Alert.alert('Atenção', 'Selecione um produto.'); return; }
    const qtd = parseInt(quantidade);
    if (!qtd || qtd <= 0) { Alert.alert('Atenção', 'Informe uma quantidade válida.'); return; }

    // ⚠️ DEFEITO 1: quando semUsuario=true, envia null como usuário
    const uid = semUsuario ? null : usuario?.id;
    registrarEntrada(produtoSelecionado.id, qtd, observacao, uid);

    Alert.alert('Sucesso', `Entrada de ${qtd} unidades registrada.`);
    setQuantidade('');
    setObservacao('');
    setProdutoSelecionado(null);
    setMovimentacoes(getMovimentacoes());
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.secao}>Registrar Entrada</Text>

      <Text style={styles.label}>Produto</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
        {produtos.map((p) => (
          <TouchableOpacity
            key={p.id}
            style={[styles.chip, produtoSelecionado?.id === p.id && styles.chipSelecionado]}
            onPress={() => setProdutoSelecionado(p)}
            testID={`chip-produto-${p.id}`}
          >
            <Text style={{ color: produtoSelecionado?.id === p.id ? '#fff' : '#333', fontSize: 13 }}>
              {p.nome}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {produtoSelecionado && (
        <View style={styles.infoProduto}>
          <Text style={styles.infoProdutoTexto}>
            Estoque atual: <Text style={{ fontWeight: 'bold' }}>{produtoSelecionado.quantidade}</Text>
          </Text>
        </View>
      )}

      <Text style={styles.label}>Quantidade</Text>
      <TextInput
        style={styles.input}
        value={quantidade}
        onChangeText={setQuantidade}
        keyboardType="numeric"
        placeholder="0"
        testID="input-quantidade-entrada"
      />

      <Text style={styles.label}>Observação</Text>
      <TextInput
        style={[styles.input, { height: 80 }]}
        value={observacao}
        onChangeText={setObservacao}
        multiline
        placeholder="Opcional..."
        testID="input-observacao-entrada"
      />

      {/* Toggle para simular o defeito 1 em sala de aula */}
      <TouchableOpacity
        style={[styles.toggleDefeito, semUsuario && styles.toggleDefeitoAtivo]}
        onPress={() => setSemUsuario(!semUsuario)}
        testID="toggle-sem-usuario"
      >
        <Text style={{ color: semUsuario ? '#fff' : '#e53935', fontSize: 13, fontWeight: '600' }}>
          ⚠️ Simular Defeito 1: Sem Usuário Responsável {semUsuario ? '(ATIVO)' : '(inativo)'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.botao} onPress={handleEntrada} testID="btn-confirmar-entrada">
        <Text style={styles.botaoTexto}>Confirmar Entrada</Text>
      </TouchableOpacity>

      <Text style={[styles.secao, { marginTop: 24 }]}>Histórico Recente</Text>
      {movimentacoes.filter(m => m.tipo === 'entrada').slice(0, 10).map((m) => (
        <View key={m.id} style={styles.historicoItem}>
          <Text style={styles.historicoNome}>{m.produto_nome}</Text>
          <Text style={styles.historicoDetalhe}>
            +{m.quantidade} un • {m.usuario_nome || '⚠️ Sem usuário'} • {m.created_at?.slice(0, 16)}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  secao: { fontSize: 17, fontWeight: 'bold', color: '#1a1a1a', marginBottom: 12 },
  label: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 4 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 11, fontSize: 15, backgroundColor: '#fff', marginBottom: 14 },
  chip: { borderWidth: 1, borderColor: '#ddd', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, marginRight: 8, backgroundColor: '#fff' },
  chipSelecionado: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
  infoProduto: { backgroundColor: '#e3f2fd', borderRadius: 8, padding: 10, marginBottom: 14 },
  infoProdutoTexto: { fontSize: 14, color: '#0d47a1' },
  toggleDefeito: { borderWidth: 1.5, borderColor: '#e53935', borderRadius: 8, padding: 10, marginBottom: 14, alignItems: 'center' },
  toggleDefeitoAtivo: { backgroundColor: '#e53935' },
  botao: { backgroundColor: '#43a047', borderRadius: 10, padding: 14, alignItems: 'center' },
  botaoTexto: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  historicoItem: { backgroundColor: '#fff', borderRadius: 8, padding: 12, marginBottom: 8, elevation: 1 },
  historicoNome: { fontSize: 14, fontWeight: '600', color: '#1a1a1a' },
  historicoDetalhe: { fontSize: 12, color: '#666', marginTop: 2 },
});
import { useState, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ScrollView,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { getAllProdutos, registrarSaida, getMovimentacoes } from '../../database/db';
import { useAuth } from '../../hooks/useAuth';

export default function SaidaScreen() {
  const { usuario } = useAuth();
  const [produtos, setProdutos] = useState([]);
  const [movimentacoes, setMovimentacoes] = useState([]);
  const [produtoSelecionado, setProdutoSelecionado] = useState(null);
  const [quantidade, setQuantidade] = useState('');
  const [observacao, setObservacao] = useState('');
  const [semUsuario, setSemUsuario] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setProdutos(getAllProdutos());
      setMovimentacoes(getMovimentacoes());
    }, [])
  );

  function handleSaida() {
    if (!produtoSelecionado) { Alert.alert('Atenção', 'Selecione um produto.'); return; }
    const qtd = parseInt(quantidade);
    if (!qtd || qtd <= 0) { Alert.alert('Atenção', 'Informe uma quantidade válida.'); return; }

    // ⚠️ DEFEITO 3: não há validação de saldo — estoque ficará negativo se qtd > estoque atual
    const uid = semUsuario ? null : usuario?.id;
    registrarSaida(produtoSelecionado.id, qtd, observacao, uid);

    // Recarrega para mostrar estoque negativo
    const atualizado = getAllProdutos().find(p => p.id === produtoSelecionado.id);
    const msg = (atualizado?.quantidade ?? 0) < 0
      ? `⚠️ Atenção: estoque ficou negativo (${atualizado.quantidade})!`
      : `Saída de ${qtd} unidades registrada.`;

    Alert.alert('Saída Registrada', msg);
    setQuantidade('');
    setObservacao('');
    setProdutoSelecionado(null);
    setMovimentacoes(getMovimentacoes());
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.secao}>Registrar Saída</Text>

      <Text style={styles.label}>Produto</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
        {produtos.map((p) => (
          <TouchableOpacity
            key={p.id}
            style={[styles.chip, produtoSelecionado?.id === p.id && styles.chipSelecionado]}
            onPress={() => setProdutoSelecionado(p)}
            testID={`chip-saida-${p.id}`}
          >
            <Text style={{ color: produtoSelecionado?.id === p.id ? '#fff' : '#333', fontSize: 13 }}>
              {p.nome}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {produtoSelecionado && (
        <View style={[styles.infoProduto, produtoSelecionado.quantidade <= 0 && { backgroundColor: '#ffebee' }]}>
          <Text style={styles.infoProdutoTexto}>
            Estoque atual:{' '}
            <Text style={{ fontWeight: 'bold', color: produtoSelecionado.quantidade <= 0 ? '#e53935' : '#1a1a1a' }}>
              {produtoSelecionado.quantidade}
            </Text>
          </Text>
        </View>
      )}

      <Text style={styles.label}>Quantidade a retirar</Text>
      <TextInput
        style={styles.input}
        value={quantidade}
        onChangeText={setQuantidade}
        keyboardType="numeric"
        placeholder="0"
        testID="input-quantidade-saida"
      />

      <Text style={styles.label}>Observação</Text>
      <TextInput
        style={[styles.input, { height: 80 }]}
        value={observacao}
        onChangeText={setObservacao}
        multiline
        placeholder="Opcional..."
      />

      <TouchableOpacity
        style={[styles.toggleDefeito, semUsuario && styles.toggleDefeitoAtivo]}
        onPress={() => setSemUsuario(!semUsuario)}
        testID="toggle-sem-usuario-saida"
      >
        <Text style={{ color: semUsuario ? '#fff' : '#e53935', fontSize: 13, fontWeight: '600' }}>
          ⚠️ Simular Defeito 1: Sem Usuário {semUsuario ? '(ATIVO)' : '(inativo)'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.botao} onPress={handleSaida} testID="btn-confirmar-saida">
        <Text style={styles.botaoTexto}>Confirmar Saída</Text>
      </TouchableOpacity>

      <Text style={[styles.secao, { marginTop: 24 }]}>Histórico Recente</Text>
      {movimentacoes.filter(m => m.tipo === 'saida').slice(0, 10).map((m) => (
        <View key={m.id} style={styles.historicoItem}>
          <Text style={styles.historicoNome}>{m.produto_nome}</Text>
          <Text style={styles.historicoDetalhe}>
            -{m.quantidade} un • {m.usuario_nome || '⚠️ Sem usuário'} • {m.created_at?.slice(0, 16)}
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
  chipSelecionado: { backgroundColor: '#e53935', borderColor: '#e53935' },
  infoProduto: { backgroundColor: '#e8f5e9', borderRadius: 8, padding: 10, marginBottom: 14 },
  infoProdutoTexto: { fontSize: 14, color: '#1b5e20' },
  toggleDefeito: { borderWidth: 1.5, borderColor: '#e53935', borderRadius: 8, padding: 10, marginBottom: 14, alignItems: 'center' },
  toggleDefeitoAtivo: { backgroundColor: '#e53935' },
  botao: { backgroundColor: '#e53935', borderRadius: 10, padding: 14, alignItems: 'center' },
  botaoTexto: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  historicoItem: { backgroundColor: '#fff', borderRadius: 8, padding: 12, marginBottom: 8, elevation: 1 },
  historicoNome: { fontSize: 14, fontWeight: '600', color: '#1a1a1a' },
  historicoDetalhe: { fontSize: 12, color: '#666', marginTop: 2 },
});
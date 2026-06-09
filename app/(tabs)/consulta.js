import { useState, useCallback } from 'react';
import {
  View, Text, TextInput, FlatList,
  TouchableOpacity, StyleSheet,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getAllProdutos, searchProdutos, getMovimentacoes } from '../../database/db';

export default function ConsultaScreen() {
  const [termo, setTermo] = useState('');
  const [produtos, setProdutos] = useState([]);
  const [detalheProduto, setDetalheProduto] = useState(null);
  const [movimentacoesProduto, setMovimentacoesProduto] = useState([]);

  useFocusEffect(
    useCallback(() => {
      setProdutos(getAllProdutos()); // ⚠️ DEFEITO 2 visível aqui
    }, [])
  );

  function handleBusca(text) {
    setTermo(text);
    if (text.trim().length === 0) {
      setProdutos(getAllProdutos());
    } else {
      // ⚠️ DEFEITO 2: searchProdutos não filtra deleted=0
      setProdutos(searchProdutos(text.trim()));
    }
    setDetalheProduto(null);
  }

  function verDetalhe(produto) {
    setDetalheProduto(produto);
    setMovimentacoesProduto(getMovimentacoes(produto.id));
  }

  if (detalheProduto) {
    return (
      <View style={styles.container}>
        <TouchableOpacity style={styles.voltar} onPress={() => setDetalheProduto(null)}>
          <Ionicons name="arrow-back" size={20} color="#0066CC" />
          <Text style={{ color: '#0066CC', marginLeft: 4 }}>Voltar</Text>
        </TouchableOpacity>
        <View style={styles.detalheCard}>
          <Text style={styles.detalheNome}>{detalheProduto.nome}</Text>
          {detalheProduto.deleted === 1 && (
            <Text style={styles.tagDeletado}>⚠️ PRODUTO EXCLUÍDO (Defeito 2)</Text>
          )}
          <Text style={styles.detalheInfo}>Código: {detalheProduto.codigo}</Text>
          <Text style={styles.detalheInfo}>Categoria: {detalheProduto.categoria}</Text>
          <Text style={styles.detalheInfo}>Preço: R$ {parseFloat(detalheProduto.preco).toFixed(2)}</Text>
          <Text style={[styles.detalheInfo, { fontWeight: 'bold', color: detalheProduto.quantidade < 0 ? '#e53935' : '#1a1a1a' }]}>
            Estoque: {detalheProduto.quantidade} unidades
          </Text>
        </View>

        <Text style={styles.secao}>Histórico de Movimentações</Text>
        <FlatList
          data={movimentacoesProduto}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <View style={styles.movItem}>
              <View style={[styles.movTipo, { backgroundColor: item.tipo === 'entrada' ? '#e8f5e9' : '#ffebee' }]}>
                <Text style={{ color: item.tipo === 'entrada' ? '#43a047' : '#e53935', fontWeight: 'bold', fontSize: 12 }}>
                  {item.tipo.toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.movQtd}>
                  {item.tipo === 'entrada' ? '+' : '-'}{item.quantidade} unidades
                </Text>
                <Text style={styles.movUsuario}>
                  {item.usuario_nome || '⚠️ Sem usuário registrado'} • {item.created_at?.slice(0, 16)}
                </Text>
              </View>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.vazio}>Sem movimentações.</Text>}
          contentContainerStyle={{ padding: 16 }}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.buscaContainer}>
        <Ionicons name="search-outline" size={20} color="#999" style={{ marginRight: 8 }} />
        <TextInput
          style={styles.buscaInput}
          value={termo}
          onChangeText={handleBusca}
          placeholder="Buscar por nome, código ou categoria..."
          testID="input-busca"
        />
        {termo.length > 0 && (
          <TouchableOpacity onPress={() => handleBusca('')}>
            <Ionicons name="close-circle" size={20} color="#999" />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={produtos}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <TouchableOpacity style={[styles.card, item.deleted === 1 && styles.cardDeletado]} onPress={() => verDetalhe(item)}>
            <View style={styles.cardHeader}>
              <Text style={styles.nome}>{item.nome}</Text>
              {item.deleted === 1 && <Text style={styles.tagDeletadoSmall}>EXCLUÍDO</Text>}
              <Text style={[styles.qtd, { color: item.quantidade < 0 ? '#e53935' : item.quantidade === 0 ? '#fb8c00' : '#43a047' }]}>
                {item.quantidade}
              </Text>
            </View>
            <Text style={styles.codigo}>{item.codigo} • {item.categoria}</Text>
          </TouchableOpacity>
        )}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={<Text style={styles.vazio}>Nenhum produto encontrado.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  buscaContainer: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', margin: 16, borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 10, elevation: 2,
  },
  buscaInput: { flex: 1, fontSize: 14, color: '#1a1a1a' },
  card: { backgroundColor: '#fff', borderRadius: 10, padding: 14, marginBottom: 8, elevation: 1 },
  cardDeletado: { opacity: 0.5, borderWidth: 1, borderColor: '#e53935' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  nome: { fontSize: 15, fontWeight: '600', color: '#1a1a1a', flex: 1 },
  tagDeletadoSmall: { fontSize: 10, color: '#e53935', fontWeight: 'bold', marginRight: 6 },
  qtd: { fontSize: 16, fontWeight: 'bold' },
  codigo: { fontSize: 12, color: '#999', marginTop: 3 },
  vazio: { textAlign: 'center', color: '#aaa', marginTop: 60 },
  voltar: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  detalheCard: { backgroundColor: '#fff', margin: 16, borderRadius: 12, padding: 18, elevation: 2 },
  detalheNome: { fontSize: 20, fontWeight: 'bold', color: '#1a1a1a', marginBottom: 8 },
  tagDeletado: { color: '#e53935', fontWeight: 'bold', marginBottom: 8 },
  detalheInfo: { fontSize: 14, color: '#444', marginBottom: 4 },
  secao: { fontSize: 15, fontWeight: 'bold', paddingHorizontal: 16, marginBottom: 4, color: '#1a1a1a' },
  movItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 8, padding: 12, marginBottom: 8, elevation: 1 },
  movTipo: { borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6 },
  movQtd: { fontSize: 14, fontWeight: '600', color: '#1a1a1a' },
  movUsuario: { fontSize: 12, color: '#666', marginTop: 2 },
});
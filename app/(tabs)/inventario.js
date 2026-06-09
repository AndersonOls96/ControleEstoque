import { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert, TextInput,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getAllProdutos, deleteProduto, createProduto } from '../../database/db';
import { useAuth } from '../../hooks/useAuth';

export default function InventarioScreen() {
  const { usuario } = useAuth();
  const [produtos, setProdutos] = useState([]);
  const [modalVisivel, setModalVisivel] = useState(false);
  const [form, setForm] = useState({
    nome: '', codigo: '', categoria: '', preco: '', quantidade: '', quantidade_minima: '5',
  });

  useFocusEffect(
    useCallback(() => { carregarProdutos(); }, [])
  );

  function carregarProdutos() {
    const lista = getAllProdutos(); // ⚠️ DEFEITO 2: retorna deletados também
    setProdutos(lista);
  }

  function confirmarExclusao(produto) {
    Alert.alert(
      'Excluir Produto',
      `Deseja excluir "${produto.nome}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir', style: 'destructive',
          onPress: () => {
            deleteProduto(produto.id);
            carregarProdutos();
          },
        },
      ]
    );
  }

  function salvarProduto() {
    if (!form.nome.trim() || !form.codigo.trim()) {
      Alert.alert('Atenção', 'Nome e código são obrigatórios.');
      return;
    }
    createProduto({
      ...form,
      preco: parseFloat(form.preco) || 0,
      quantidade: parseInt(form.quantidade) || 0,
      quantidade_minima: parseInt(form.quantidade_minima) || 5,
    });
    setForm({ nome: '', codigo: '', categoria: '', preco: '', quantidade: '', quantidade_minima: '5' });
    setModalVisivel(false);
    carregarProdutos();
  }

  function corQuantidade(qtd, min) {
    if (qtd <= 0) return '#e53935';
    if (qtd <= min) return '#fb8c00';
    return '#43a047';
  }

  const renderItem = ({ item }) => (
    <View style={[styles.card, item.deleted === 1 && styles.cardDeletado]}>
      <View style={styles.cardHeader}>
        <Text style={styles.nome}>{item.nome}</Text>
        {item.deleted === 1 && <Text style={styles.tagDeletado}>EXCLUÍDO</Text>}
        <TouchableOpacity onPress={() => confirmarExclusao(item)}>
          <Ionicons name="trash-outline" size={20} color="#e53935" />
        </TouchableOpacity>
      </View>
      <Text style={styles.codigo}>Cód: {item.codigo} | {item.categoria}</Text>
      <View style={styles.cardFooter}>
        <Text style={styles.preco}>R$ {parseFloat(item.preco).toFixed(2)}</Text>
        <Text style={[styles.quantidade, { color: corQuantidade(item.quantidade, item.quantidade_minima) }]}>
          Qtd: {item.quantidade}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={produtos}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={<Text style={styles.vazio}>Nenhum produto cadastrado.</Text>}
      />

      <TouchableOpacity style={styles.fab} onPress={() => setModalVisivel(true)}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      {modalVisivel && (
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitulo}>Novo Produto</Text>
            {['nome', 'codigo', 'categoria', 'preco', 'quantidade', 'quantidade_minima'].map((campo) => (
              <TextInput
                key={campo}
                style={styles.input}
                placeholder={campo.charAt(0).toUpperCase() + campo.slice(1).replace('_', ' ')}
                value={form[campo]}
                onChangeText={(v) => setForm({ ...form, [campo]: v })}
                keyboardType={['preco', 'quantidade', 'quantidade_minima'].includes(campo) ? 'numeric' : 'default'}
                testID={`input-${campo}`}
              />
            ))}
            <View style={styles.modalBotoes}>
              <TouchableOpacity style={styles.btnCancelar} onPress={() => setModalVisivel(false)}>
                <Text style={{ color: '#666' }}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnSalvar} onPress={salvarProduto} testID="btn-salvar-produto">
                <Text style={{ color: '#fff', fontWeight: 'bold' }}>Salvar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  card: { backgroundColor: '#fff', borderRadius: 10, padding: 14, marginBottom: 10, elevation: 2 },
  cardDeletado: { opacity: 0.5, borderWidth: 1, borderColor: '#e53935' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  nome: { fontSize: 16, fontWeight: 'bold', color: '#1a1a1a', flex: 1 },
  tagDeletado: { fontSize: 11, color: '#e53935', fontWeight: 'bold', marginRight: 8 },
  codigo: { fontSize: 13, color: '#666' },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  preco: { fontSize: 14, color: '#333' },
  quantidade: { fontSize: 14, fontWeight: 'bold' },
  vazio: { textAlign: 'center', color: '#999', marginTop: 60, fontSize: 15 },
  fab: {
    position: 'absolute', bottom: 24, right: 24,
    backgroundColor: '#0066CC', width: 56, height: 56,
    borderRadius: 28, justifyContent: 'center', alignItems: 'center', elevation: 6,
  },
  modalOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20,
  },
  modal: { backgroundColor: '#fff', borderRadius: 14, padding: 20 },
  modalTitulo: { fontSize: 18, fontWeight: 'bold', marginBottom: 16, color: '#1a1a1a' },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 10, marginBottom: 10, fontSize: 14 },
  modalBotoes: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 4 },
  btnCancelar: { padding: 10 },
  btnSalvar: { backgroundColor: '#0066CC', borderRadius: 8, paddingHorizontal: 20, paddingVertical: 10 },
});
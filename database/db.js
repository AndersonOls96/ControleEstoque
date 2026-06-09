import * as SQLite from 'expo-sqlite';

let _db = null;

export function getDatabase() {
  if (!_db) {
    _db = SQLite.openDatabaseSync('estoque.db');
  }
  return _db;
}

export async function initDatabase() {
  const db = getDatabase();

  db.execSync(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      senha TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  db.execSync(`
    CREATE TABLE IF NOT EXISTS produtos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      descricao TEXT,
      codigo TEXT UNIQUE,
      categoria TEXT,
      preco REAL DEFAULT 0,
      quantidade INTEGER DEFAULT 0,
      quantidade_minima INTEGER DEFAULT 5,
      deleted INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // ⚠️ DEFEITO 1: usuario_id permite NULL — movimentações não registram responsável
  db.execSync(`
    CREATE TABLE IF NOT EXISTS movimentacoes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      produto_id INTEGER NOT NULL,
      tipo TEXT NOT NULL CHECK(tipo IN ('entrada','saida')),
      quantidade INTEGER NOT NULL,
      observacao TEXT,
      usuario_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (produto_id) REFERENCES produtos(id)
    );
  `);

  // Seed usuário
  const usuarioExiste = db.getFirstSync(
    "SELECT id FROM usuarios WHERE email = 'admin@empresa.com'"
  );
  if (!usuarioExiste) {
    db.runSync(
      "INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)",
      ['Administrador', 'admin@empresa.com', '123456']
    );
  }

  // Seed produtos
  const produtoExiste = db.getFirstSync(
    "SELECT id FROM produtos WHERE codigo = 'PROD001'"
  );
  if (!produtoExiste) {
    const produtos = [
      ['Notebook Dell', 'Notebook 15 polegadas', 'PROD001', 'Eletrônicos', 3500.00, 10, 3],
      ['Mouse Logitech', 'Mouse sem fio', 'PROD002', 'Periféricos', 120.00, 25, 5],
      ['Teclado Mecânico', 'Teclado switch azul', 'PROD003', 'Periféricos', 350.00, 8, 2],
      ['Monitor 24"', 'Monitor Full HD', 'PROD004', 'Eletrônicos', 1200.00, 4, 2],
      ['Headset Gamer', 'Headset 7.1 surround', 'PROD005', 'Periféricos', 250.00, 15, 3],
    ];
    for (const p of produtos) {
      db.runSync(
        `INSERT INTO produtos
         (nome, descricao, codigo, categoria, preco, quantidade, quantidade_minima)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        p
      );
    }
  }
}

// ─── PRODUTOS ────────────────────────────────────────────────

export function getAllProdutos() {
  const db = getDatabase();
  // ⚠️ DEFEITO 2: não filtra deleted=0 → produtos excluídos aparecem na listagem
  return db.getAllSync("SELECT * FROM produtos ORDER BY nome");
}

export function searchProdutos(termo) {
  const db = getDatabase();
  // ⚠️ DEFEITO 2 (também na busca): excluídos continuam aparecendo
  return db.getAllSync(
    "SELECT * FROM produtos WHERE nome LIKE ? OR codigo LIKE ? OR categoria LIKE ?",
    [`%${termo}%`, `%${termo}%`, `%${termo}%`]
  );
}

export function getProdutoById(id) {
  const db = getDatabase();
  return db.getFirstSync("SELECT * FROM produtos WHERE id = ?", [id]);
}

export function createProduto(dados) {
  const db = getDatabase();
  const result = db.runSync(
    `INSERT INTO produtos (nome, descricao, codigo, categoria, preco, quantidade, quantidade_minima)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      dados.nome, dados.descricao || '', dados.codigo,
      dados.categoria || '', dados.preco || 0,
      dados.quantidade || 0, dados.quantidade_minima || 5,
    ]
  );
  return result.lastInsertRowId;
}

export function updateProduto(id, dados) {
  const db = getDatabase();
  db.runSync(
    `UPDATE produtos SET nome=?, descricao=?, codigo=?, categoria=?, preco=?, quantidade_minima=?
     WHERE id=?`,
    [dados.nome, dados.descricao || '', dados.codigo,
     dados.categoria || '', dados.preco || 0,
     dados.quantidade_minima || 5, id]
  );
}

export function deleteProduto(id) {
  const db = getDatabase();
  // Soft delete — mas DEFEITO 2 faz com que ainda apareça nas buscas
  db.runSync("UPDATE produtos SET deleted=1 WHERE id=?", [id]);
}

// ─── MOVIMENTAÇÕES ───────────────────────────────────────────

export function getMovimentacoes(produtoId = null) {
  const db = getDatabase();
  if (produtoId) {
    return db.getAllSync(
      `SELECT m.*, p.nome as produto_nome, u.nome as usuario_nome
       FROM movimentacoes m
       JOIN produtos p ON m.produto_id = p.id
       LEFT JOIN usuarios u ON m.usuario_id = u.id
       WHERE m.produto_id = ?
       ORDER BY m.created_at DESC`,
      [produtoId]
    );
  }
  return db.getAllSync(
    `SELECT m.*, p.nome as produto_nome, u.nome as usuario_nome
     FROM movimentacoes m
     JOIN produtos p ON m.produto_id = p.id
     LEFT JOIN usuarios u ON m.usuario_id = u.id
     ORDER BY m.created_at DESC LIMIT 100`
  );
}

export function registrarEntrada(produtoId, quantidade, observacao, usuarioId) {
  const db = getDatabase();
  // ⚠️ DEFEITO 1: usuarioId não é validado nem obrigatório
  db.runSync(
    `INSERT INTO movimentacoes (produto_id, tipo, quantidade, observacao, usuario_id)
     VALUES (?, 'entrada', ?, ?, ?)`,
    [produtoId, quantidade, observacao || '', usuarioId || null]
  );
  db.runSync(
    "UPDATE produtos SET quantidade = quantidade + ? WHERE id = ?",
    [quantidade, produtoId]
  );
}

export function registrarSaida(produtoId, quantidade, observacao, usuarioId) {
  const db = getDatabase();
  // ⚠️ DEFEITO 3: não valida se há saldo suficiente → estoque fica negativo
  db.runSync(
    `INSERT INTO movimentacoes (produto_id, tipo, quantidade, observacao, usuario_id)
     VALUES (?, 'saida', ?, ?, ?)`,
    [produtoId, quantidade, observacao || '', usuarioId || null]
  );
  db.runSync(
    "UPDATE produtos SET quantidade = quantidade - ? WHERE id = ?",
    [quantidade, produtoId]
  );
}

// ─── RELATÓRIOS ──────────────────────────────────────────────

export function getEstoqueResumo() {
  const db = getDatabase();
  // ⚠️ DEFEITO 4 (relacionado ao 2): conta produtos deletados no total geral
  return db.getFirstSync(`
    SELECT
      COUNT(*) as total_produtos,
      SUM(CASE WHEN quantidade <= 0 THEN 1 ELSE 0 END) as sem_estoque,
      SUM(CASE WHEN quantidade > 0 AND quantidade <= quantidade_minima THEN 1 ELSE 0 END) as estoque_baixo,
      SUM(quantidade * preco) as valor_total
    FROM produtos
  `);
}

export function getMovimentacoesResumo() {
  const db = getDatabase();
  return db.getAllSync(`
    SELECT
      strftime('%Y-%m', created_at) as mes,
      tipo,
      COUNT(*) as total_movimentacoes,
      SUM(quantidade) as total_quantidade
    FROM movimentacoes
    GROUP BY strftime('%Y-%m', created_at), tipo
    ORDER BY mes DESC
    LIMIT 12
  `);
}

export function getProdutosAbaixoMinimo() {
  const db = getDatabase();
  return db.getAllSync(
    "SELECT * FROM produtos WHERE quantidade <= quantidade_minima AND deleted = 0 ORDER BY quantidade ASC"
  );
}

// ─── SINCRONIZAÇÃO SIMULADA ──────────────────────────────────

// ⚠️ DEFEITO 5: sync retorna "sucesso" mas não aplica dados do servidor na UI
export async function sincronizarComServidor() {
  return new Promise((resolve) => {
    setTimeout(() => {
      const falha = Math.random() > 0.4;
      if (falha) {
        // Bug: diz que sincronizou mas não atualiza os dados locais
        resolve({ success: true, sincronizado: false, mensagem: 'Sincronizado com sucesso' });
      } else {
        resolve({ success: false, erro: 'Timeout ao conectar ao servidor' });
      }
    }, 1500);
  });
}
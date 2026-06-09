import { createContext, useContext, useState } from 'react';
import { getDatabase } from '../database/db';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(false);

  async function login(email, senha) {
    setCarregando(true);
    try {
      const db = getDatabase();
      const user = db.getFirstSync(
        "SELECT id, nome, email FROM usuarios WHERE email = ? AND senha = ?",
        [email, senha]
      );
      if (user) {
        setUsuario(user);
        return { sucesso: true };
      }
      return { sucesso: false, erro: 'Email ou senha incorretos.' };
    } catch {
      return { sucesso: false, erro: 'Erro ao realizar login.' };
    } finally {
      setCarregando(false);
    }
  }

  function logout() { setUsuario(null); }

  return (
    <AuthContext.Provider value={{ usuario, login, logout, carregando }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}
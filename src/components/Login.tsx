import React, { useState, useEffect } from 'react';
import { useWebAuthn } from '../hooks/useWebAuthn';
import { Utilizador } from '../types';

interface LoginProps {
  onLogin: (utilizador: Utilizador) => void;
}

const API_BASE = 'http://localhost:3001/api';

export default function Login({ onLogin }: LoginProps) {
  const [nome, setNome] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [utilizadores, setUtilizadores] = useState<Utilizador[]>([]);
  const [modoWebAuthn, setModoWebAuthn] = useState(false);
  const [utilizadorSelecionado, setUtilizadorSelecionado] = useState<Utilizador | null>(null);
  
  const { isSupported, authenticate, register, hasCredential, loading: webAuthnLoading } = useWebAuthn();

  // Carregar lista de utilizadores
  useEffect(() => {
    fetch(`${API_BASE}/utilizadores`)
      .then(res => res.json())
      .then(data => setUtilizadores(data))
      .catch(() => setError('Erro ao carregar utilizadores'));
  }, []);

  // Login com password
  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome, password }),
      });

      const data = await response.json();

      if (response.ok && data.sucesso) {
        onLogin(data.utilizador);
      } else {
        setError(data.erro || 'Erro no login');
      }
    } catch {
      setError('Erro de conexão com o servidor');
    } finally {
      setLoading(false);
    }
  };

  // Login com WebAuthn
  const handleWebAuthnLogin = async () => {
    if (!utilizadorSelecionado) {
      setError('Selecione um utilizador');
      return;
    }

    const success = await authenticate(utilizadorSelecionado.id);
    
    if (success) {
      onLogin(utilizadorSelecionado);
    } else {
      setError('Autenticação biométrica falhou');
    }
  };

  // Registar WebAuthn para utilizador
  const handleRegisterWebAuthn = async () => {
    if (!utilizadorSelecionado) {
      setError('Selecione um utilizador');
      return;
    }

    const success = await register(utilizadorSelecionado.id, utilizadorSelecionado.nome);
    
    if (success) {
      alert('✅ Credencial biométrica registada com sucesso!');
    }
  };

  // Verificar se utilizador tem credencial WebAuthn
  const checkUserCredential = async (user: Utilizador) => {
    setUtilizadorSelecionado(user);
    const has = await hasCredential(user.id);
    
    if (has && modoWebAuthn) {
      // Tentar autenticar automaticamente
      handleWebAuthnLogin();
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.loginBox}>
        <div style={styles.header}>
          <div style={styles.logo}>🏪</div>
          <h1 style={styles.title}>Meu Super Pro</h1>
          <p style={styles.subtitle}>Gestão de Faturas com Segurança Avançada</p>
        </div>

        {error && (
          <div style={styles.error}>
            ⚠️ {error}
          </div>
        )}

        {!modoWebAuthn ? (
          // Modo Password
          <form onSubmit={handlePasswordLogin}>
            <div style={styles.formGroup}>
              <label style={styles.label}>👤 Utilizador</label>
              <select
                style={styles.select}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              >
                <option value="">Selecione o utilizador</option>
                {utilizadores.map(u => (
                  <option key={u.id} value={u.nome}>
                    {u.nome} {u.is_admin ? '(Admin)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>🔑 Palavra-passe</label>
              <input
                type="password"
                style={styles.input}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Digite a palavra-passe"
                required
              />
            </div>

            <button
              type="submit"
              style={styles.buttonPrimary}
              disabled={loading}
            >
              {loading ? '🔄 A entrar...' : '🔓 Entrar'}
            </button>
          </form>
        ) : (
          // Modo WebAuthn
          <div>
            <div style={styles.formGroup}>
              <label style={styles.label}>👤 Selecione o utilizador</label>
              <select
                style={styles.select}
                onChange={(e) => {
                  const user = utilizadores.find(u => u.id === e.target.value);
                  if (user) checkUserCredential(user);
                }}
              >
                <option value="">Selecione</option>
                {utilizadores.map(u => (
                  <option key={u.id} value={u.id}>
                    {u.nome}
                  </option>
                ))}
              </select>
            </div>

            {utilizadorSelecionado && (
              <div style={styles.webAuthnButtons}>
                <button
                  onClick={handleWebAuthnLogin}
                  style={styles.buttonBiometric}
                  disabled={webAuthnLoading}
                >
                  🔐 Entrar com Biometria/Chave
                </button>
                
                <button
                  onClick={handleRegisterWebAuthn}
                  style={styles.buttonSecondary}
                  disabled={webAuthnLoading}
                >
                  ➕ Registar Nova Credencial
                </button>
              </div>
            )}
          </div>
        )}

        {/* Toggle entre modos */}
        {isSupported && (
          <div style={styles.toggleMode}>
            <button
              type="button"
              onClick={() => setModoWebAuthn(!modoWebAuthn)}
              style={styles.toggleButton}
            >
              {modoWebAuthn 
                ? '👈 Voltar para Password' 
                : '🔐 Entrar com Biometria/Chave de Segurança'}
            </button>
          </div>
        )}

        {/* Info sobre WebAuthn */}
        {isSupported && (
          <div style={styles.info}>
            <p>💡 O WebAuthn permite autenticação sem passwords usando:</p>
            <ul style={styles.list}>
              <li>🔐 Leitor de impressão digital</li>
              <li>🔑 Chave de segurança USB (YubiKey, etc.)</li>
              <li>📱 Face ID / Touch ID</li>
              <li>💻 Windows Hello</li>
            </ul>
          </div>
        )}

        {!isSupported && (
          <div style={styles.warning}>
            ⚠️ O seu navegador não suporta WebAuthn.
            Use Chrome, Edge, Safari ou Firefox atualizado.
          </div>
        )}

        <div style={styles.footer}>
          <p>🔒 Dados protegidos com PostgreSQL local</p>
          <p>📜 Certificados digitais para assinatura de faturas</p>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
  },
  loginBox: {
    background: 'white',
    borderRadius: '20px',
    padding: '40px',
    width: '100%',
    maxWidth: '450px',
    boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
  },
  header: {
    textAlign: 'center',
    marginBottom: '30px',
  },
  logo: {
    width: '80px',
    height: '80px',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    borderRadius: '20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '40px',
    margin: '0 auto 20px',
  },
  title: {
    color: '#333',
    fontSize: '28px',
    marginBottom: '5px',
  },
  subtitle: {
    color: '#666',
    fontSize: '14px',
  },
  error: {
    background: '#f8d7da',
    color: '#721c24',
    padding: '12px',
    borderRadius: '8px',
    marginBottom: '20px',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  formGroup: {
    marginBottom: '20px',
  },
  label: {
    display: 'block',
    marginBottom: '8px',
    fontWeight: 600,
    color: '#333',
  },
  select: {
    width: '100%',
    padding: '12px 15px',
    border: '2px solid #e0e0e0',
    borderRadius: '8px',
    fontSize: '15px',
    backgroundColor: 'white',
  },
  input: {
    width: '100%',
    padding: '12px 15px',
    border: '2px solid #e0e0e0',
    borderRadius: '8px',
    fontSize: '15px',
  },
  buttonPrimary: {
    width: '100%',
    padding: '15px',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.3s',
  },
  buttonBiometric: {
    width: '100%',
    padding: '15px',
    background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: 600,
    cursor: 'pointer',
    marginBottom: '10px',
  },
  buttonSecondary: {
    width: '100%',
    padding: '12px',
    background: '#ecf0f1',
    color: '#333',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    cursor: 'pointer',
  },
  toggleMode: {
    marginTop: '20px',
    textAlign: 'center',
  },
  toggleButton: {
    background: 'transparent',
    border: 'none',
    color: '#667eea',
    cursor: 'pointer',
    fontSize: '14px',
    textDecoration: 'underline',
  },
  webAuthnButtons: {
    marginTop: '20px',
  },
  info: {
    marginTop: '20px',
    padding: '15px',
    background: '#e3f2fd',
    borderRadius: '8px',
    fontSize: '13px',
    color: '#1976d2',
  },
  list: {
    marginTop: '10px',
    paddingLeft: '20px',
  },
  warning: {
    marginTop: '20px',
    padding: '15px',
    background: '#fff3cd',
    borderRadius: '8px',
    fontSize: '13px',
    color: '#856404',
  },
  footer: {
    marginTop: '30px',
    paddingTop: '20px',
    borderTop: '1px solid #e0e0e0',
    textAlign: 'center',
    fontSize: '12px',
    color: '#999',
  },
};

import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import { Utilizador } from './types';

const API_BASE = 'http://localhost:3001/api';

function App() {
  const [utilizador, setUtilizador] = useState<Utilizador | null>(null);
  const [loading, setLoading] = useState(true);
  const [dbConnected, setDbConnected] = useState(false);

  // Verificar conexão com a base de dados ao iniciar
  useEffect(() => {
    checkHealth();
    const interval = setInterval(checkHealth, 10000);
    return () => clearInterval(interval);
  }, []);

  const checkHealth = async () => {
    try {
      const response = await fetch(`${API_BASE}/health`);
      const data = await response.json();
      setDbConnected(data.database === 'connected');
    } catch {
      setDbConnected(false);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (user: Utilizador) => {
    setUtilizador(user);
  };

  const handleLogout = () => {
    setUtilizador(null);
  };

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.loadingBox}>
          <div style={styles.logo}>🏪</div>
          <h1>Meu Super Pro</h1>
          <p>🔄 A iniciar...</p>
        </div>
      </div>
    );
  }

  if (!dbConnected) {
    return (
      <div style={styles.errorContainer}>
        <div style={styles.errorBox}>
          <div style={styles.errorIcon}>⚠️</div>
          <h2>Base de Dados Não Conectada</h2>
          <p>Não foi possível ligar ao PostgreSQL.</p>
          <div style={styles.errorHelp}>
            <p><strong>Verifique:</strong></p>
            <ul>
              <li>Se o PostgreSQL está instalado e em execução</li>
              <li>Se as credenciais estão corretas</li>
              <li>Se a porta 5432 está disponível</li>
            </ul>
          </div>
          <button onClick={checkHealth} style={styles.retryButton}>
            🔄 Tentar Novamente
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.app}>
      {utilizador ? (
        <Dashboard utilizador={utilizador} onLogout={handleLogout} />
      ) : (
        <Login onLogin={handleLogin} />
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  app: {
    minHeight: '100vh',
  },
  loadingContainer: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  },
  loadingBox: {
    background: 'white',
    padding: '40px',
    borderRadius: '20px',
    textAlign: 'center',
    boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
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
  errorContainer: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    padding: '20px',
  },
  errorBox: {
    background: 'white',
    padding: '40px',
    borderRadius: '20px',
    textAlign: 'center',
    boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
    maxWidth: '500px',
  },
  errorIcon: {
    fontSize: '60px',
    marginBottom: '20px',
  },
  errorHelp: {
    textAlign: 'left',
    background: '#f8f9fa',
    padding: '20px',
    borderRadius: '8px',
    margin: '20px 0',
    fontSize: '14px',
  },
  retryButton: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 600,
  },
};

export default App;

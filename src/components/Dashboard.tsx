import React, { useState, useEffect } from 'react';
import { Utilizador, Fornecedor, Fatura, NotaCredito, Certificado } from '../../types';
import FaturasTab from './tabs/FaturasTab';
import FornecedoresTab from './tabs/FornecedoresTab';
import NotasCreditoTab from './tabs/NotasCreditoTab';
import RelatoriosTab from './tabs/RelatoriosTab';
import ConfiguracoesTab from './tabs/ConfiguracoesTab';
import CertificadosTab from './tabs/CertificadosTab';

interface DashboardProps {
  utilizador: Utilizador;
  onLogout: () => void;
}

type TabType = 'faturas' | 'fornecedores' | 'notas-credito' | 'relatorios' | 'certificados' | 'configuracoes';

const API_BASE = 'http://localhost:3001/api';

export default function Dashboard({ utilizador, onLogout }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<TabType>('faturas');
  const [dbStatus, setDbStatus] = useState<'connected' | 'disconnected'>('disconnected');
  const [faturasAVencer, setFaturasAVencer] = useState<Fatura[]>([]);
  const [backupStatus, setBackupStatus] = useState<any>(null);
  const [showBackupModal, setShowBackupModal] = useState(false);

  // Verificar status da base de dados e backup
  useEffect(() => {
    checkStatus();
    const interval = setInterval(checkStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  // Verificar faturas a vencer
  useEffect(() => {
    checkFaturas();
  }, []);

  const checkStatus = async () => {
    try {
      const response = await fetch(`${API_BASE}/health`);
      const data = await response.json();
      setDbStatus(data.database === 'connected' ? 'connected' : 'disconnected');
      setBackupStatus(data.backup);
      
      // Verificar se backup é necessário
      if (data.backup && data.backup.backupPendente) {
        setShowBackupModal(true);
      }
    } catch {
      setDbStatus('disconnected');
    }
  };

  const checkFaturas = async () => {
    try {
      const response = await fetch(`${API_BASE}/faturas?estado=pendentes`);
      const data = await response.json();
      
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);
      
      const aVencer = data.filter((f: Fatura) => {
        if (!f.data_vencimento) return false;
        const vencimento = new Date(f.data_vencimento);
        const diff = Math.ceil((vencimento.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
        return diff <= 5 && diff >= 0;
      });
      
      setFaturasAVencer(aVencer);
    } catch (err) {
      console.error('Erro ao verificar faturas:', err);
    }
  };

  const realizarBackup = async () => {
    try {
      const response = await fetch(`${API_BASE}/backup/realizar`, {
        method: 'POST',
      });
      const data = await response.json();
      
      if (data.sucesso) {
        alert('✅ Backup realizado com sucesso!\nFicheiro: ' + data.ficheiro);
        setShowBackupModal(false);
        checkStatus();
      } else {
        alert('❌ Erro ao realizar backup: ' + data.erro);
      }
    } catch (err) {
      alert('❌ Erro ao realizar backup');
    }
  };

  const renderTab = () => {
    switch (activeTab) {
      case 'faturas':
        return <FaturasTab utilizador={utilizador} />;
      case 'fornecedores':
        return <FornecedoresTab />;
      case 'notas-credito':
        return <NotasCreditoTab />;
      case 'relatorios':
        return <RelatoriosTab />;
      case 'certificados':
        return <CertificadosTab />;
      case 'configuracoes':
        return <ConfiguracoesTab utilizador={utilizador} />;
      default:
        return <FaturasTab utilizador={utilizador} />;
    }
  };

  // Calcular dias desde o último backup
  const diasDesdeBackup = () => {
    if (!backupStatus?.ultimoBackup) return null;
    const ultimo = new Date(backupStatus.ultimoBackup);
    const agora = new Date();
    return Math.floor((agora.getTime() - ultimo.getTime()) / (1000 * 60 * 60 * 24));
  };

  const dias = diasDesdeBackup();
  const backupAtrasado = dias === null || dias >= 3;

  return (
    <div style={styles.container}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.logoSection}>
          <div style={styles.logo}>🏪</div>
          <div>
            <h1 style={styles.title}>Meu Super Pro</h1>
            <p style={styles.subtitle}>Gestão de Faturas</p>
          </div>
        </div>

        <div style={styles.userSection}>
          <div style={styles.dbStatus}>
            <span style={dbStatus === 'connected' ? styles.statusOk : styles.statusError}>
              {dbStatus === 'connected' ? '🟢' : '🔴'} PostgreSQL
            </span>
          </div>
          
          {/* Indicador de Backup */}
          <div 
            style={backupAtrasado ? styles.backupAlert : styles.backupOk}
            onClick={realizarBackup}
            title="Clique para fazer backup agora"
          >
            {backupAtrasado ? '⚠️ Backup Pendente' : '💾 Backup OK'}
          </div>
          
          <div style={styles.userInfo}>
            <span>👤 {utilizador.nome}</span>
            {utilizador.is_admin && <span style={styles.adminBadge}>👑 ADMIN</span>}
          </div>
          
          <button onClick={onLogout} style={styles.logoutButton}>
            🚪 Sair
          </button>
        </div>
      </header>

      {/* Alerta de Backup Obrigatório */}
      {showBackupModal && (
        <div style={styles.backupModalOverlay}>
          <div style={styles.backupModal}>
            <div style={styles.backupModalIcon}>⚠️</div>
            <h2 style={styles.backupModalTitle}>Backup Obrigatório</h2>
            <p style={styles.backupModalText}>
              Já passaram <strong>{dias || 'vários'} dias</strong> desde o último backup.
            </p>
            <p style={styles.backupModalText}>
              É <strong>OBRIGATÓRIO</strong> efetuar uma cópia de segurança regularmente 
              para proteger os seus dados.
            </p>
            <div style={styles.backupModalButtons}>
              <button onClick={realizarBackup} style={styles.buttonBackupNow}>
                💾 Fazer Backup Agora
              </button>
              <button 
                onClick={() => setShowBackupModal(false)} 
                style={styles.buttonBackupLater}
              >
                ⏰ Lembrar-me Depois
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Alertas de faturas a vencer */}
      {faturasAVencer.length > 0 && (
        <div style={styles.alertBox}>
          <div style={styles.alertIcon}>⏰</div>
          <div>
            <strong>Faturas a vencer em breve:</strong>
            <ul style={styles.alertList}>
              {faturasAVencer.map(f => (
                <li key={f.id}>
                  {f.fornecedor_nome} - {f.numero_fatura} (vence em {' '}
                  {Math.ceil((new Date(f.data_vencimento!).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} dias)
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Tabs */}
      <nav style={styles.tabs}>
        <button
          onClick={() => setActiveTab('faturas')}
          style={activeTab === 'faturas' ? styles.tabActive : styles.tab}
        >
          📝 Faturas
        </button>
        <button
          onClick={() => setActiveTab('fornecedores')}
          style={activeTab === 'fornecedores' ? styles.tabActive : styles.tab}
        >
          🏢 Fornecedores
        </button>
        <button
          onClick={() => setActiveTab('notas-credito')}
          style={activeTab === 'notas-credito' ? styles.tabActive : styles.tab}
        >
          📄 Notas de Crédito
        </button>
        <button
          onClick={() => setActiveTab('relatorios')}
          style={activeTab === 'relatorios' ? styles.tabActive : styles.tab}
        >
          📊 Relatórios
        </button>
        <button
          onClick={() => setActiveTab('certificados')}
          style={activeTab === 'certificados' ? styles.tabActive : styles.tab}
        >
          🔐 Certificados
        </button>
        {utilizador.is_admin && (
          <button
            onClick={() => setActiveTab('configuracoes')}
            style={activeTab === 'configuracoes' ? styles.tabActive : styles.tab}
          >
            ⚙️ Configurações
          </button>
        )}
      </nav>

      {/* Content */}
      <main style={styles.content}>
        {renderTab()}
      </main>

      {/* Footer */}
      <footer style={styles.footer}>
        <p>🔒 Meu Super Pro v1.0.0 | PostgreSQL Local | WebAuthn | Certificados Digitais</p>
        {backupStatus?.ultimoBackup && (
          <p style={styles.footerBackup}>
            Último backup: {new Date(backupStatus.ultimoBackup).toLocaleDateString('pt-PT')} 
            ({dias} dias atrás)
          </p>
        )}
      </footer>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    background: 'white',
    padding: '15px 30px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
  },
  logoSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '15px',
  },
  logo: {
    width: '50px',
    height: '50px',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '24px',
  },
  title: {
    color: '#333',
    fontSize: '22px',
    margin: 0,
  },
  subtitle: {
    color: '#666',
    fontSize: '12px',
    margin: 0,
  },
  userSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '15px',
  },
  dbStatus: {
    fontSize: '13px',
  },
  statusOk: {
    color: '#27ae60',
  },
  statusError: {
    color: '#e74c3c',
  },
  backupOk: {
    background: '#d4edda',
    color: '#155724',
    padding: '5px 12px',
    borderRadius: '15px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  backupAlert: {
    background: '#f8d7da',
    color: '#721c24',
    padding: '5px 12px',
    borderRadius: '15px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
    animation: 'pulse 2s infinite',
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    fontSize: '14px',
    color: '#333',
  },
  adminBadge: {
    background: '#9c27b0',
    color: 'white',
    padding: '3px 8px',
    borderRadius: '12px',
    fontSize: '11px',
  },
  logoutButton: {
    background: '#e74c3c',
    color: 'white',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
  },
  backupModalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2000,
  },
  backupModal: {
    background: 'white',
    padding: '40px',
    borderRadius: '16px',
    textAlign: 'center',
    maxWidth: '450px',
    boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
  },
  backupModalIcon: {
    fontSize: '60px',
    marginBottom: '15px',
  },
  backupModalTitle: {
    color: '#e74c3c',
    marginBottom: '20px',
  },
  backupModalText: {
    color: '#333',
    marginBottom: '15px',
    lineHeight: 1.5,
  },
  backupModalButtons: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    marginTop: '25px',
  },
  buttonBackupNow: {
    background: '#27ae60',
    color: 'white',
    border: 'none',
    padding: '15px 30px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: 600,
  },
  buttonBackupLater: {
    background: '#ecf0f1',
    color: '#666',
    border: 'none',
    padding: '12px 30px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
  },
  alertBox: {
    background: '#fff3cd',
    border: '2px solid #f39c12',
    borderRadius: '8px',
    padding: '15px 20px',
    margin: '20px 30px 0',
    display: 'flex',
    gap: '15px',
    alignItems: 'flex-start',
  },
  alertIcon: {
    fontSize: '24px',
  },
  alertList: {
    marginTop: '8px',
    paddingLeft: '20px',
    fontSize: '13px',
  },
  tabs: {
    display: 'flex',
    gap: '5px',
    padding: '15px 30px 0',
    flexWrap: 'wrap',
  },
  tab: {
    padding: '12px 20px',
    border: 'none',
    background: 'rgba(255,255,255,0.3)',
    color: 'white',
    borderRadius: '8px 8px 0 0',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 500,
  },
  tabActive: {
    padding: '12px 20px',
    border: 'none',
    background: 'white',
    color: '#333',
    borderRadius: '8px 8px 0 0',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 600,
  },
  content: {
    flex: 1,
    padding: '20px 30px',
  },
  footer: {
    background: 'rgba(0,0,0,0.1)',
    padding: '15px',
    textAlign: 'center',
    fontSize: '12px',
    color: 'rgba(255,255,255,0.8)',
  },
  footerBackup: {
    marginTop: '5px',
    fontSize: '11px',
    opacity: 0.8,
  },
};

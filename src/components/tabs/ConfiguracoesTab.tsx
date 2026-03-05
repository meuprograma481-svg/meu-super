import React, { useState, useEffect } from 'react';
import { Utilizador, DatabaseConfig } from '../../types';

interface ConfiguracoesTabProps {
  utilizador: Utilizador;
}

const API_BASE = 'http://localhost:3001/api';

export default function ConfiguracoesTab({ utilizador }: ConfiguracoesTabProps) {
  const [dbConfig, setDbConfig] = useState<Partial<DatabaseConfig>>({});
  const [utilizadores, setUtilizadores] = useState<Utilizador[]>([]);
  const [backups, setBackups] = useState<any[]>([]);
  const [backupStatus, setBackupStatus] = useState<any>(null);
  const [showDbForm, setShowDbForm] = useState(false);
  const [showUserForm, setShowUserForm] = useState(false);
  const [realizandoBackup, setRealizandoBackup] = useState(false);
  
  // Form DB
  const [host, setHost] = useState('');
  const [port, setPort] = useState('5432');
  const [database, setDatabase] = useState('');
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  
  // Form User
  const [novoUserNome, setNovoUserNome] = useState('');
  const [novoUserEmail, setNovoUserEmail] = useState('');
  const [novoUserPassword, setNovoUserPassword] = useState('');
  const [novoUserAdmin, setNovoUserAdmin] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [configRes, usersRes, backupsRes, statusRes] = await Promise.all([
        fetch(`${API_BASE}/config/database`),
        fetch(`${API_BASE}/utilizadores`),
        fetch(`${API_BASE}/backup/listar`),
        fetch(`${API_BASE}/backup/status`),
      ]);
      
      const config = await configRes.json();
      setDbConfig(config);
      setHost(config.host);
      setPort(config.port.toString());
      setDatabase(config.database);
      setUser(config.user);
      
      setUtilizadores(await usersRes.json());
      setBackups(await backupsRes.json());
      setBackupStatus(await statusRes.json());
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
    }
  };

  const salvarDbConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const response = await fetch(`${API_BASE}/config/database`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host,
          port: parseInt(port),
          database,
          user,
          password,
        }),
      });

      if (response.ok) {
        alert('✅ Configuração guardada! Reinicie a aplicação.');
        setShowDbForm(false);
      } else {
        const data = await response.json();
        alert('❌ Erro: ' + data.erro);
      }
    } catch (err) {
      alert('❌ Erro ao guardar configuração');
    }
  };

  const criarUtilizador = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const response = await fetch(`${API_BASE}/utilizadores`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: novoUserNome,
          email: novoUserEmail,
          password: novoUserPassword,
          isAdmin: novoUserAdmin,
        }),
      });

      if (response.ok) {
        alert('✅ Utilizador criado!');
        setShowUserForm(false);
        resetUserForm();
        loadData();
      } else {
        const data = await response.json();
        alert('❌ Erro: ' + data.erro);
      }
    } catch (err) {
      alert('❌ Erro ao criar utilizador');
    }
  };

  const resetUserForm = () => {
    setNovoUserNome('');
    setNovoUserEmail('');
    setNovoUserPassword('');
    setNovoUserAdmin(false);
  };

  const realizarBackupManual = async () => {
    setRealizandoBackup(true);
    try {
      const response = await fetch(`${API_BASE}/backup/realizar`, {
        method: 'POST',
      });
      const data = await response.json();
      
      if (data.sucesso) {
        alert('✅ Backup realizado com sucesso!\nFicheiro: ' + data.ficheiro);
        loadData();
      } else {
        alert('❌ Erro: ' + data.erro);
      }
    } catch (err) {
      alert('❌ Erro ao realizar backup');
    } finally {
      setRealizandoBackup(false);
    }
  };

  const exportarBackup = async () => {
    try {
      const response = await fetch(`${API_BASE}/backup/export`);
      const data = await response.json();
      
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `meu-super-pro-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      alert('✅ Backup exportado!');
    } catch (err) {
      alert('❌ Erro ao exportar backup');
    }
  };

  const importarBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const msg = '⚠️ ATENÇÃO!\n\n' +
                'Esta ação irá SUBSTITUIR todos os dados existentes.\n' +
                'Tem a certeza que deseja continuar?';
    
    if (!confirm(msg)) {
      e.target.value = '';
      return;
    }

    try {
      const text = await file.text();
      const data = JSON.parse(text);
      
      const response = await fetch(`${API_BASE}/backup/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dados: data.dados }),
      });

      if (response.ok) {
        alert('✅ Backup importado com sucesso!');
        loadData();
      } else {
        const result = await response.json();
        alert('❌ Erro: ' + result.erro);
      }
    } catch (err) {
      alert('❌ Erro ao importar backup');
    } finally {
      e.target.value = '';
    }
  };

  const inicializarDB = async () => {
    const msg = '⚠️ ATENÇÃO!\n\n' +
                'Isto irá criar/alterar as tabelas na base de dados.\n' +
                'Dados existentes não serão apagados.\n\n' +
                'Deseja continuar?';
    
    if (!confirm(msg)) return;

    try {
      const response = await fetch(`${API_BASE}/db/init`, {
        method: 'POST',
      });

      if (response.ok) {
        alert('✅ Base de dados inicializada!');
      } else {
        const data = await response.json();
        alert('❌ Erro: ' + data.erro);
      }
    } catch (err) {
      alert('❌ Erro ao inicializar base de dados');
    }
  };

  const formatarTamanho = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const diasDesdeBackup = () => {
    if (!backupStatus?.ultimoBackup) return null;
    const ultimo = new Date(backupStatus.ultimoBackup);
    const agora = new Date();
    return Math.floor((agora.getTime() - ultimo.getTime()) / (1000 * 60 * 60 * 24));
  };

  const dias = diasDesdeBackup();
  const backupAtrasado = dias === null || dias >= 3;

  if (!utilizador.is_admin) {
    return (
      <div style={styles.container}>
        <div style={styles.accessDenied}>
          <h2>⛔ Acesso Negado</h2>
          <p>Apenas administradores podem aceder às configurações.</p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>⚙️ Configurações</h2>

      {/* Estado do Backup */}
      <div style={{...styles.card, background: backupAtrasado ? '#fff3cd' : '#d4edda'}}>
        <h3 style={styles.cardTitle}>💾 Estado do Backup</h3>
        
        <div style={styles.backupStatus}>
          <div>
            <p><strong>Último backup:</strong> {backupStatus?.ultimoBackup 
              ? new Date(backupStatus.ultimoBackup).toLocaleString('pt-PT')
              : 'Nunca'}</p>
            {dias !== null && <p><strong>Dias desde último backup:</strong> {dias}</p>}
          </div>
          
          <div style={styles.backupActions}>
            <button 
              onClick={realizarBackupManual} 
              style={styles.buttonBackup}
              disabled={realizandoBackup}
            >
              {realizandoBackup ? '🔄 A realizar...' : '💾 Backup Agora'}
            </button>
          </div>
        </div>

        {backupAtrasado && (
          <div style={styles.backupWarning}>
            ⚠️ <strong>Backup obrigatório!</strong> Já passaram {dias || 'vários'} dias desde o último backup.
          </div>
        )}

        {/* Lista de Backups */}
        {backups.length > 0 && (
          <div style={styles.backupsList}>
            <h4>Backups Disponíveis:</h4>
            {backups.slice(0, 5).map((backup, index) => (
              <div key={index} style={styles.backupItem}>
                <span>{backup.nome}</span>
                <span style={styles.backupInfo}>
                  {new Date(backup.data).toLocaleDateString('pt-PT')} - {formatarTamanho(backup.tamanho)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Base de Dados */}
      <div style={styles.card}>
        <div style={styles.cardHeader}>
          <h3 style={styles.cardTitle}>🗄️ Base de Dados PostgreSQL</h3>
          <button onClick={() => setShowDbForm(!showDbForm)} style={styles.buttonSecondary}>
            {showDbForm ? 'Cancelar' : 'Editar'}
          </button>
        </div>

        {showDbForm ? (
          <form onSubmit={salvarDbConfig}>
            <div style={styles.formGrid}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Host</label>
                <input
                  type="text"
                  style={styles.input}
                  value={host}
                  onChange={(e) => setHost(e.target.value)}
                  required
                />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Porta</label>
                <input
                  type="number"
                  style={styles.input}
                  value={port}
                  onChange={(e) => setPort(e.target.value)}
                  required
                />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Base de Dados</label>
                <input
                  type="text"
                  style={styles.input}
                  value={database}
                  onChange={(e) => setDatabase(e.target.value)}
                  required
                />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Utilizador</label>
                <input
                  type="text"
                  style={styles.input}
                  value={user}
                  onChange={(e) => setUser(e.target.value)}
                  required
                />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Password</label>
                <input
                  type="password"
                  style={styles.input}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>
            <button type="submit" style={styles.buttonPrimary}>
              💾 Guardar Configuração
            </button>
          </form>
        ) : (
          <div style={styles.infoGrid}>
            <div><strong>Host:</strong> {dbConfig.host}</div>
            <div><strong>Porta:</strong> {dbConfig.port}</div>
            <div><strong>Base de Dados:</strong> {dbConfig.database}</div>
            <div><strong>Utilizador:</strong> {dbConfig.user}</div>
          </div>
        )}

        <div style={styles.actions}>
          <button onClick={inicializarDB} style={styles.buttonWarning}>
            🔄 Inicializar Tabelas
          </button>
        </div>
      </div>

      {/* Utilizadores */}
      <div style={styles.card}>
        <div style={styles.cardHeader}>
          <h3 style={styles.cardTitle}>👥 Gestão de Utilizadores</h3>
          <button onClick={() => setShowUserForm(!showUserForm)} style={styles.buttonSecondary}>
            {showUserForm ? 'Cancelar' : '➕ Novo'}
          </button>
        </div>

        {showUserForm && (
          <form onSubmit={criarUtilizador} style={styles.formNovoUser}>
            <div style={styles.formGrid}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Nome</label>
                <input
                  type="text"
                  style={styles.input}
                  value={novoUserNome}
                  onChange={(e) => setNovoUserNome(e.target.value)}
                  required
                />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Email</label>
                <input
                  type="email"
                  style={styles.input}
                  value={novoUserEmail}
                  onChange={(e) => setNovoUserEmail(e.target.value)}
                />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Password</label>
                <input
                  type="password"
                  style={styles.input}
                  value={novoUserPassword}
                  onChange={(e) => setNovoUserPassword(e.target.value)}
                  required
                />
              </div>
            </div>
            <div style={styles.checkboxGroup}>
              <input
                type="checkbox"
                id="isAdmin"
                checked={novoUserAdmin}
                onChange={(e) => setNovoUserAdmin(e.target.checked)}
              />
              <label htmlFor="isAdmin">Administrador</label>
            </div>
            <button type="submit" style={styles.buttonSuccess}>
              💾 Criar Utilizador
            </button>
          </form>
        )}

        <div style={styles.usersList}>
          {utilizadores.map(u => (
            <div key={u.id} style={styles.userItem}>
              <span>{u.nome}</span>
              {u.is_admin && <span style={styles.adminBadge}>👑 Admin</span>}
              {u.webauthn_enabled && <span style={styles.webauthnBadge}>🔐 WebAuthn</span>}
            </div>
          ))}
        </div>
      </div>

      {/* Backup e Restauração */}
      <div style={styles.card}>
        <h3 style={styles.cardTitle}>💾 Backup e Restauração</h3>
        
        <div style={styles.backupActionsGrid}>
          <button onClick={exportarBackup} style={styles.buttonPrimary}>
            📥 Exportar Backup
          </button>
          
          <label style={styles.fileInputLabel}>
            📤 Importar Backup
            <input
              type="file"
              accept=".json"
              onChange={importarBackup}
              style={styles.fileInput}
            />
          </label>
        </div>

        <div style={styles.backupInfo}>
          <p>ℹ️ <strong>Informações importantes:</strong></p>
          <ul style={styles.list}>
            <li>Os backups são realizados automaticamente a cada 3 dias</li>
            <li>Os backups incluem: utilizadores, fornecedores, faturas e notas de crédito</li>
            <li>Os ficheiros de backup são guardados na pasta <code>backups/</code></li>
            <li>A importação de backup <strong>substitui todos os dados existentes</strong></li>
          </ul>
        </div>
      </div>

      {/* Informações */}
      <div style={styles.infoBox}>
        <h4>ℹ️ Informações do Sistema</h4>
        <p><strong>Versão:</strong> 1.0.0</p>
        <p><strong>Stack:</strong> Electron + React + PostgreSQL</p>
        <p><strong>Segurança:</strong> WebAuthn + Certificados Digitais</p>
        <p><strong>Conformidade:</strong> Legislação portuguesa (DL 363/2010)</p>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    animation: 'fadeIn 0.3s ease-out',
  },
  title: {
    color: 'white',
    marginBottom: '20px',
  },
  accessDenied: {
    background: 'white',
    padding: '40px',
    borderRadius: '12px',
    textAlign: 'center',
    color: '#e74c3c',
  },
  card: {
    background: 'white',
    borderRadius: '12px',
    padding: '25px',
    marginBottom: '20px',
    boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
  },
  cardTitle: {
    margin: 0,
    color: '#333',
  },
  buttonPrimary: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 600,
  },
  buttonSecondary: {
    background: '#ecf0f1',
    color: '#333',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '6px',
        cursor: 'pointer',
    fontSize: '13px',
  },
  buttonSuccess: {
    background: '#27ae60',
    color: 'white',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 600,
  },
  buttonBackup: {
    background: '#27ae60',
    color: 'white',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 600,
  },
  buttonWarning: {
    background: '#f39c12',
    color: 'white',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    marginTop: '15px',
  },
  backupStatus: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '15px',
  },
  backupActions: {
    display: 'flex',
    gap: '10px',
  },
  backupWarning: {
    background: '#f8d7da',
    color: '#721c24',
    padding: '12px',
    borderRadius: '6px',
    marginTop: '15px',
  },
  backupsList: {
    marginTop: '20px',
    paddingTop: '15px',
    borderTop: '1px solid #e0e0e0',
  },
  backupItem: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '8px',
    background: '#f8f9fa',
    borderRadius: '4px',
    marginBottom: '5px',
    fontSize: '13px',
  },
  backupInfo: {
    color: '#666',
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '15px',
    marginBottom: '15px',
  },
  formGroup: {
    marginBottom: '10px',
  },
  label: {
    display: 'block',
    marginBottom: '5px',
    fontWeight: 600,
    color: '#333',
    fontSize: '14px',
  },
  input: {
    width: '100%',
    padding: '10px',
    border: '2px solid #e0e0e0',
    borderRadius: '6px',
    fontSize: '14px',
  },
  checkboxGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '15px',
  },
  infoGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '10px',
    color: '#666',
  },
  actions: {
    marginTop: '15px',
  },
  formNovoUser: {
    background: '#f8f9fa',
    padding: '20px',
    borderRadius: '8px',
    marginBottom: '20px',
  },
  usersList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  userItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px',
    background: '#f8f9fa',
    borderRadius: '6px',
  },
  adminBadge: {
    background: '#9c27b0',
    color: 'white',
    padding: '3px 8px',
    borderRadius: '12px',
    fontSize: '11px',
  },
  webauthnBadge: {
    background: '#27ae60',
    color: 'white',
    padding: '3px 8px',
    borderRadius: '12px',
    fontSize: '11px',
  },
  backupActionsGrid: {
    display: 'flex',
    gap: '15px',
    marginBottom: '15px',
  },
  fileInputLabel: {
    background: '#ecf0f1',
    color: '#333',
    padding: '10px 20px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 600,
    display: 'inline-block',
  },
  fileInput: {
    display: 'none',
  },
  backupInfo: {
    background: '#e3f2fd',
    padding: '15px',
    borderRadius: '8px',
    color: '#1976d2',
    fontSize: '13px',
  },
  list: {
    marginTop: '10px',
    paddingLeft: '20px',
  },
  infoBox: {
    background: '#e3f2fd',
    padding: '20px',
    borderRadius: '12px',
    color: '#1976d2',
  },
};

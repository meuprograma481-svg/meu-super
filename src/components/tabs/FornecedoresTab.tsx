import React, { useState, useEffect } from 'react';
import { Fornecedor } from '../../types';

const API_BASE = 'http://localhost:3001/api';

export default function FornecedoresTab() {
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  
  // Form state
  const [nome, setNome] = useState('');
  const [nif, setNif] = useState('');
  const [morada, setMorada] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');

  useEffect(() => {
    loadFornecedores();
  }, []);

  const loadFornecedores = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/fornecedores`);
      setFornecedores(await response.json());
    } catch (err) {
      console.error('Erro ao carregar fornecedores:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const response = await fetch(`${API_BASE}/fornecedores`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome, nif, morada, telefone, email }),
      });

      if (response.ok) {
        alert('✅ Fornecedor adicionado com sucesso!');
        setShowForm(false);
        resetForm();
        loadFornecedores();
      } else {
        const data = await response.json();
        alert('❌ Erro: ' + data.erro);
      }
    } catch (err) {
      alert('❌ Erro ao adicionar fornecedor');
    }
  };

  const handleApagar = async (fornecedor: Fornecedor) => {
    const msg = `⚠️ TEM A CERTEZA QUE DESEJA APAGAR?\n\n` +
                `Fornecedor: ${fornecedor.nome}\n` +
                `${fornecedor.nif ? `NIF: ${fornecedor.nif}\n` : ''}` +
                `\n❌ ATENÇÃO: Todas as faturas e notas de crédito associadas a este fornecedor também serão apagadas!\n\n` +
                `Esta ação não pode ser desfeita!`;
    
    if (!confirm(msg)) return;

    try {
      const response = await fetch(`${API_BASE}/fornecedores/${fornecedor.id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        alert('✅ Fornecedor apagado com sucesso!');
        loadFornecedores();
      } else {
        const data = await response.json();
        alert('❌ Erro: ' + data.erro);
      }
    } catch (err) {
      alert('❌ Erro ao apagar fornecedor');
    }
  };

  const resetForm = () => {
    setNome('');
    setNif('');
    setMorada('');
    setTelefone('');
    setEmail('');
  };

  if (loading) {
    return <div style={styles.loading}>🔄 A carregar...</div>;
  }

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <h2 style={styles.title}>🏢 Gestão de Fornecedores</h2>
        <button onClick={() => setShowForm(!showForm)} style={styles.buttonPrimary}>
          {showForm ? '❌ Cancelar' : '➕ Novo Fornecedor'}
        </button>
      </div>

      {/* Formulário */}
      {showForm && (
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>Novo Fornecedor</h3>
          <form onSubmit={handleSubmit}>
            <div style={styles.formGrid}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Nome *</label>
                <input
                  type="text"
                  style={styles.input}
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Nome do fornecedor"
                  required
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>NIF</label>
                <input
                  type="text"
                  style={styles.input}
                  value={nif}
                  onChange={(e) => setNif(e.target.value)}
                  placeholder="999999999"
                  maxLength={9}
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Telefone</label>
                <input
                  type="tel"
                  style={styles.input}
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="999999999"
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Email</label>
                <input
                  type="email"
                  style={styles.input}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@exemplo.com"
                />
              </div>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Morada</label>
              <textarea
                style={styles.textarea}
                value={morada}
                onChange={(e) => setMorada(e.target.value)}
                placeholder="Morada completa"
                rows={2}
              />
            </div>

            <button type="submit" style={styles.buttonSuccess}>
              💾 Guardar Fornecedor
            </button>
          </form>
        </div>
      )}

      {/* Lista */}
      <div style={styles.card}>
        <h3 style={styles.cardTitle}>Fornecedores ({fornecedores.length})</h3>
        
        {fornecedores.length === 0 ? (
          <p style={styles.empty}>Nenhum fornecedor registado</p>
        ) : (
          <div style={styles.grid}>
            {fornecedores.map(fornecedor => (
              <div key={fornecedor.id} style={styles.fornecedorCard}>
                <div style={styles.fornecedorHeader}>
                  <h4 style={styles.fornecedorNome}>{fornecedor.nome}</h4>
                  <button
                    onClick={() => handleApagar(fornecedor)}
                    style={styles.buttonSmallDanger}
                    title="Apagar fornecedor"
                  >
                    🗑️
                  </button>
                </div>
                
                <div style={styles.fornecedorInfo}>
                  {fornecedor.nif && (
                    <p><strong>NIF:</strong> {fornecedor.nif}</p>
                  )}
                  {fornecedor.telefone && (
                    <p><strong>Telefone:</strong> {fornecedor.telefone}</p>
                  )}
                  {fornecedor.email && (
                    <p><strong>Email:</strong> {fornecedor.email}</p>
                  )}
                  {fornecedor.morada && (
                    <p><strong>Morada:</strong> {fornecedor.morada}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    animation: 'fadeIn 0.3s ease-out',
  },
  loading: {
    textAlign: 'center',
    padding: '40px',
    color: 'white',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
  },
  title: {
    color: 'white',
    margin: 0,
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
  buttonSuccess: {
    background: '#27ae60',
    color: 'white',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 600,
  },
  buttonSmallDanger: {
    background: '#e74c3c',
    color: 'white',
    border: 'none',
    padding: '5px 10px',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px',
  },
  card: {
    background: 'white',
    borderRadius: '12px',
    padding: '25px',
    marginBottom: '20px',
    boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
  },
  cardTitle: {
    marginTop: 0,
    marginBottom: '20px',
    color: '#333',
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '15px',
    marginBottom: '15px',
  },
  formGroup: {
    marginBottom: '15px',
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
  textarea: {
    width: '100%',
    padding: '10px',
    border: '2px solid #e0e0e0',
    borderRadius: '6px',
    fontSize: '14px',
    resize: 'vertical',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '15px',
  },
  fornecedorCard: {
    background: '#f8f9fa',
    borderRadius: '8px',
    padding: '15px',
    borderLeft: '4px solid #667eea',
  },
  fornecedorHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '10px',
  },
  fornecedorNome: {
    margin: 0,
    color: '#333',
  },
  fornecedorInfo: {
    fontSize: '13px',
    color: '#666',
  },
  empty: {
    textAlign: 'center',
    color: '#999',
    padding: '40px',
  },
};

import React, { useState, useEffect } from 'react';
import { NotaCredito, Fornecedor } from '../../types';

const API_BASE = 'http://localhost:3001/api';

export default function NotasCreditoTab() {
  const [notas, setNotas] = useState<NotaCredito[]>([]);
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [erroDuplicado, setErroDuplicado] = useState('');
  
  // Form state
  const [fornecedorId, setFornecedorId] = useState('');
  const [numeroNota, setNumeroNota] = useState('');
  const [valor, setValor] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [notasRes, fornecedoresRes] = await Promise.all([
        fetch(`${API_BASE}/notas-credito`),
        fetch(`${API_BASE}/fornecedores`),
      ]);
      
      setNotas(await notasRes.json());
      setFornecedores(await fornecedoresRes.json());
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
    } finally {
      setLoading(false);
    }
  };

  // Verificar se nota já existe ao digitar
  const verificarNotaExistente = async (numero: string, fornId: string) => {
    if (!numero || !fornId) return;
    
    try {
      const response = await fetch(`${API_BASE}/notas-credito/verificar/${fornId}/${numero}`);
      const data = await response.json();
      
      if (data.existe) {
        setErroDuplicado(`⚠️ Já existe uma nota de crédito com o número "${numero}" para este fornecedor!`);
      } else {
        setErroDuplicado('');
      }
    } catch (err) {
      console.error('Erro ao verificar nota:', err);
    }
  };

  const handleNumeroChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const valor = e.target.value;
    setNumeroNota(valor);
    if (fornecedorId) {
      verificarNotaExistente(valor, fornecedorId);
    }
  };

  const handleFornecedorChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const valor = e.target.value;
    setFornecedorId(valor);
    if (numeroNota) {
      verificarNotaExistente(numeroNota, valor);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (erroDuplicado) {
      alert('❌ Não pode guardar: ' + erroDuplicado);
      return;
    }
    
    try {
      const response = await fetch(`${API_BASE}/notas-credito`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          numeroNota,
          fornecedorId,
          valor: parseFloat(valor),
        }),
      });

      const data = await response.json();

      if (response.ok) {
        alert('✅ Nota de crédito criada com sucesso!');
        setShowForm(false);
        resetForm();
        loadData();
      } else {
        if (data.erro === 'NOTA_DUPLICADA') {
          alert('❌ ' + data.mensagem);
        } else {
          alert('❌ Erro: ' + data.erro);
        }
      }
    } catch (err) {
      alert('❌ Erro ao criar nota de crédito');
    }
  };

  const handleApagar = async (nota: NotaCredito) => {
    const msg = `⚠️ TEM A CERTEZA QUE DESEJA APAGAR?\n\n` +
                `Nota de Crédito: ${nota.numero_nota}\n` +
                `Fornecedor: ${nota.fornecedor_nome}\n` +
                `Valor: ${formatarValor(nota.valor)}\n\n` +
                `❌ Esta ação não pode ser desfeita!`;
    
    if (!confirm(msg)) return;

    try {
      const response = await fetch(`${API_BASE}/notas-credito/${nota.id}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (response.ok) {
        alert('✅ ' + data.mensagem);
        loadData();
      } else {
        if (data.erro === 'NOTA_UTILIZADA') {
          alert('❌ ' + data.mensagem);
        } else {
          alert('❌ Erro: ' + data.erro);
        }
      }
    } catch (err) {
      alert('❌ Erro ao apagar nota de crédito');
    }
  };

  const resetForm = () => {
    setFornecedorId('');
    setNumeroNota('');
    setValor('');
    setErroDuplicado('');
  };

  const formatarValor = (valor: number) => {
    return new Intl.NumberFormat('pt-PT', {
      style: 'currency',
      currency: 'EUR',
    }).format(valor);
  };

  const formatarData = (data: string) => {
    return new Date(data).toLocaleDateString('pt-PT');
  };

  if (loading) {
    return <div style={styles.loading}>🔄 A carregar...</div>;
  }

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <h2 style={styles.title}>📄 Notas de Crédito</h2>
        <button onClick={() => setShowForm(!showForm)} style={styles.buttonPrimary}>
          {showForm ? '❌ Cancelar' : '➕ Nova Nota de Crédito'}
        </button>
      </div>

      {/* Formulário */}
      {showForm && (
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>Nova Nota de Crédito</h3>
          
          {erroDuplicado && (
            <div style={styles.errorBox}>
              {erroDuplicado}
            </div>
          )}
          
          <form onSubmit={handleSubmit}>
            <div style={styles.formGrid}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Fornecedor *</label>
                <select
                  style={styles.select}
                  value={fornecedorId}
                  onChange={handleFornecedorChange}
                  required
                >
                  <option value="">Selecione</option>
                  {fornecedores.map(f => (
                    <option key={f.id} value={f.id}>{f.nome}</option>
                  ))}
                </select>
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Número da Nota *</label>
                <input
                  type="text"
                  style={{...styles.input, borderColor: erroDuplicado ? '#e74c3c' : '#e0e0e0'}}
                  value={numeroNota}
                  onChange={handleNumeroChange}
                  placeholder="Ex: NC-2024-001"
                  required
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Valor (€) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  style={styles.input}
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                  placeholder="0.00"
                  required
                />
              </div>
            </div>

            <button 
              type="submit" 
              style={styles.buttonSuccess}
              disabled={!!erroDuplicado}
            >
              💾 Guardar Nota de Crédito
            </button>
          </form>
        </div>
      )}

      {/* Lista */}
      <div style={styles.card}>
        <h3 style={styles.cardTitle}>Notas de Crédito Registadas ({notas.length})</h3>
        
        {notas.length === 0 ? (
          <p style={styles.empty}>Nenhuma nota de crédito registada</p>
        ) : (
          <div style={styles.tableContainer}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th>Número</th>
                  <th>Fornecedor</th>
                  <th>Valor</th>
                  <th>Data</th>
                  <th>Estado</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {notas.map(nota => (
                  <tr key={nota.id}>
                    <td>{nota.numero_nota}</td>
                    <td>{nota.fornecedor_nome}</td>
                    <td style={styles.valor}>{formatarValor(nota.valor)}</td>
                    <td>{formatarData(nota.data)}</td>
                    <td>
                      <span style={{
                        ...styles.badge,
                        backgroundColor: nota.utilizada ? '#d4edda' : '#fff3cd',
                        color: nota.utilizada ? '#155724' : '#856404',
                      }}>
                        {nota.utilizada ? '✅ Utilizada' : '📋 Disponível'}
                      </span>
                    </td>
                    <td>
                      {!nota.utilizada && (
                        <button
                          onClick={() => handleApagar(nota)}
                          style={styles.buttonSmallDanger}
                        >
                          🗑️
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
  errorBox: {
    background: '#f8d7da',
    color: '#721c24',
    padding: '12px',
    borderRadius: '8px',
    marginBottom: '15px',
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
  select: {
    width: '100%',
    padding: '10px',
    border: '2px solid #e0e0e0',
    borderRadius: '6px',
    fontSize: '14px',
    backgroundColor: 'white',
  },
  input: {
    width: '100%',
    padding: '10px',
    border: '2px solid #e0e0e0',
    borderRadius: '6px',
    fontSize: '14px',
  },
  tableContainer: {
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  valor: {
    fontWeight: 600,
    color: '#f39c12',
  },
  badge: {
    padding: '4px 10px',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: 600,
  },
  empty: {
    textAlign: 'center',
    color: '#999',
    padding: '40px',
  },
};

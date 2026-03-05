import React, { useState, useEffect } from 'react';
import { Certificado, Fatura } from '../../types';

const API_BASE = 'http://localhost:3001/api';

export default function CertificadosTab() {
  const [certificados, setCertificados] = useState<Certificado[]>([]);
  const [faturas, setFaturas] = useState<Fatura[]>([]);
  const [loading, setLoading] = useState(true);
  const [faturaSelecionada, setFaturaSelecionada] = useState('');
  const [certificadoSelecionado, setCertificadoSelecionado] = useState('');
  const [assinaturaResult, setAssinaturaResult] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [certRes, faturasRes] = await Promise.all([
        fetch(`${API_BASE}/certificados`),
        fetch(`${API_BASE}/faturas`),
      ]);
      
      setCertificados(await certRes.json());
      setFaturas(await faturasRes.json());
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
    } finally {
      setLoading(false);
    }
  };

  const gerarCertificadoTeste = async () => {
    try {
      const response = await fetch(`${API_BASE}/certificados/gerar-teste`, {
        method: 'POST',
      });
      
      if (response.ok) {
        alert('✅ Certificado de teste gerado!');
        loadData();
      } else {
        alert('❌ Erro ao gerar certificado');
      }
    } catch (err) {
      alert('❌ Erro ao gerar certificado');
    }
  };

  const assinarFatura = async () => {
    if (!faturaSelecionada || !certificadoSelecionado) {
      alert('Selecione uma fatura e um certificado');
      return;
    }

    const fatura = faturas.find(f => f.id === faturaSelecionada);
    if (!fatura) return;

    try {
      const response = await fetch(`${API_BASE}/certificados/assinar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dadosFatura: {
            id: fatura.id,
            numero_fatura: fatura.numero_fatura,
            fornecedor_id: fatura.fornecedor_id,
            valor: fatura.valor,
            data_emissao: fatura.data_emissao,
          },
          certificadoNome: certificadoSelecionado,
        }),
      });

      const data = await response.json();
      
      if (data.sucesso) {
        setAssinaturaResult(data);
        alert('✅ Fatura assinada digitalmente!');
      } else {
        alert('❌ Erro: ' + data.erro);
      }
    } catch (err) {
      alert('❌ Erro ao assinar fatura');
    }
  };

  const formatarValor = (valor: number) => {
    return new Intl.NumberFormat('pt-PT', {
      style: 'currency',
      currency: 'EUR',
    }).format(valor);
  };

  if (loading) {
    return <div style={styles.loading}>🔄 A carregar...</div>;
  }

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>🔐 Certificados Digitais</h2>

      {/* Info */}
      <div style={styles.infoCard}>
        <h4>📜 Assinatura Digital de Faturas</h4>
        <p>
          Os certificados digitais permitem assinar faturas eletronicamente,
          garantindo a autenticidade e integridade dos documentos.
        </p>
        <p style={styles.legal}>
          ✅ Conformidade com a legislação portuguesa (DL 363/2010)
        </p>
      </div>

      {/* Lista de Certificados */}
      <div style={styles.card}>
        <div style={styles.cardHeader}>
          <h3 style={styles.cardTitle}>Certificados Disponíveis</h3>
          <button onClick={gerarCertificadoTeste} style={styles.buttonSecondary}>
            ➕ Gerar Certificado de Teste
          </button>
        </div>
        
        {certificados.length === 0 ? (
          <div style={styles.empty}>
            <p>Nenhum certificado configurado</p>
            <p style={styles.emptySub}>
              Clique em "Gerar Certificado de Teste" para criar um certificado
              para testes, ou configure o seu certificado digital qualificado.
            </p>
          </div>
        ) : (
          <div style={styles.certificadosGrid}>
            {certificados.map(cert => (
              <div key={cert.nome} style={styles.certificadoCard}>
                <div style={styles.certificadoIcon}>🔐</div>
                <div style={styles.certificadoInfo}>
                  <h4>{cert.subject}</h4>
                  <p><strong>Emitido por:</strong> {cert.issuer}</p>
                  <p><strong>Válido de:</strong> {new Date(cert.validoDe).toLocaleDateString('pt-PT')}</p>
                  <p><strong>Válido até:</strong> {new Date(cert.validoAte).toLocaleDateString('pt-PT')}</p>
                  <span style={{
                    ...styles.certStatus,
                    backgroundColor: new Date(cert.validoAte) > new Date() ? '#d4edda' : '#f8d7da',
                    color: new Date(cert.validoAte) > new Date() ? '#155724' : '#721c24',
                  }}>
                    {new Date(cert.validoAte) > new Date() ? '✅ Válido' : '❌ Expirado'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Assinar Fatura */}
      {certificados.length > 0 && (
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>✍️ Assinar Fatura</h3>
          
          <div style={styles.formGrid}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Selecionar Fatura</label>
              <select
                style={styles.select}
                value={faturaSelecionada}
                onChange={(e) => setFaturaSelecionada(e.target.value)}
              >
                <option value="">Selecione uma fatura</option>
                {faturas.map(f => (
                  <option key={f.id} value={f.id}>
                    {f.numero_fatura} - {f.fornecedor_nome} ({formatarValor(f.valor)})
                  </option>
                ))}
              </select>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Selecionar Certificado</label>
              <select
                style={styles.select}
                value={certificadoSelecionado}
                onChange={(e) => setCertificadoSelecionado(e.target.value)}
              >
                <option value="">Selecione um certificado</option>
                {certificados.map(c => (
                  <option key={c.nome} value={c.nome}>
                    {c.subject}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button onClick={assinarFatura} style={styles.buttonPrimary}>
            ✍️ Assinar Fatura Digitalmente
          </button>

          {assinaturaResult && (
            <div style={styles.assinaturaResult}>
              <h4>✅ Fatura Assinada com Sucesso!</h4>
              <p><strong>Algoritmo:</strong> {assinaturaResult.algoritmo}</p>
              <p><strong>Data da Assinatura:</strong> {new Date(assinaturaResult.dataAssinatura).toLocaleString('pt-PT')}</p>
              <p style={styles.hash}>
                <strong>Assinatura (hash):</strong><br />
                {assinaturaResult.assinatura.substring(0, 50)}...
              </p>
            </div>
          )}
        </div>
      )}

      {/* Info sobre certificados qualificados */}
      <div style={styles.infoBox}>
        <h4>📋 Certificados Qualificados em Portugal</h4>
        <p>Para assinaturas legalmente válidas, utilize certificados qualificados de:</p>
        <ul style={styles.list}>
          <li>🪪 Cartão de Cidadão</li>
          <li>📇 Chave Móvel Digital</li>
          <li>🔐 Certificados de entidades certificadoras acreditadas (ECRa)</li>
        </ul>
        <p style={styles.note}>
          💡 Contacte a sua entidade certificadora para obter um certificado digital qualificado.
        </p>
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
  infoCard: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    padding: '20px',
    borderRadius: '12px',
    marginBottom: '20px',
  },
  legal: {
    marginTop: '10px',
    fontSize: '13px',
    opacity: 0.9,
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
    padding: '12px 24px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 600,
  },
  buttonSecondary: {
    background: '#ecf0f1',
    color: '#333',
    border: 'none',
    padding: '10px 16px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
  },
  empty: {
    textAlign: 'center',
    color: '#999',
    padding: '40px',
  },
  emptySub: {
    fontSize: '13px',
    marginTop: '10px',
  },
  certificadosGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '15px',
  },
  certificadoCard: {
    display: 'flex',
    gap: '15px',
    background: '#f8f9fa',
    padding: '15px',
    borderRadius: '8px',
    border: '2px solid #e0e0e0',
  },
  certificadoIcon: {
    fontSize: '32px',
  },
  certificadoInfo: {
    flex: 1,
  },
  certStatus: {
    display: 'inline-block',
    padding: '4px 10px',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: 600,
    marginTop: '10px',
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '15px',
    marginBottom: '20px',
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
  select: {
    width: '100%',
    padding: '10px',
    border: '2px solid #e0e0e0',
    borderRadius: '6px',
    fontSize: '14px',
    backgroundColor: 'white',
  },
  assinaturaResult: {
    marginTop: '20px',
    padding: '15px',
    background: '#d4edda',
    borderRadius: '8px',
    color: '#155724',
  },
  hash: {
    fontSize: '12px',
    wordBreak: 'break-all',
    marginTop: '10px',
  },
  infoBox: {
    background: '#e3f2fd',
    padding: '20px',
    borderRadius: '12px',
    color: '#1976d2',
  },
  list: {
    marginTop: '10px',
    paddingLeft: '20px',
  },
  note: {
    marginTop: '15px',
    fontSize: '13px',
    fontStyle: 'italic',
  },
  loading: {
    textAlign: 'center',
    padding: '40px',
    color: 'white',
  },
};

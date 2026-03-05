/**
 * Meu Super Pro - Backend Server
 * Express + PostgreSQL + WebAuthn + Certificados Digitais
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const forge = require('node-forge');

// WebAuthn
const {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} = require('@simplewebauthn/server');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, '../dist')));

// Configuração do PostgreSQL
let dbConfig = {
  host: 'localhost',
  port: 5432,
  database: 'meusuperpro',
  user: 'postgres',
  password: 'postgres',
};

const configPath = path.join(__dirname, '../config/database.json');
if (fs.existsSync(configPath)) {
  try {
    const customConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    dbConfig = { ...dbConfig, ...customConfig };
    console.log('✅ Configuração do PostgreSQL carregada');
  } catch (e) {
    console.warn('⚠️ Erro ao carregar configuração:', e.message);
  }
}

let pool = null;
let dbConnected = false;

function initPool() {
  if (pool) return pool;
  
  pool = new Pool({
    host: dbConfig.host,
    port: dbConfig.port,
    database: dbConfig.database,
    user: dbConfig.user,
    password: dbConfig.password,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });

  pool.on('error', (err) => {
    console.error('❌ Erro no pool PostgreSQL:', err);
    dbConnected = false;
  });

  return pool;
}

async function testConnection() {
  try {
    const client = await initPool().connect();
    const result = await client.query('SELECT NOW()');
    client.release();
    dbConnected = true;
    return true;
  } catch (err) {
    dbConnected = false;
    return false;
  }
}

// ==================== BACKUP AUTOMÁTICO ====================
const BACKUP_DIR = path.join(__dirname, '../backups');
if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

// Estado do backup
let backupStatus = {
  ultimoBackup: null,
  proximoBackup: null,
  backupPendente: false,
};

// Carregar estado do backup
const backupStatusPath = path.join(__dirname, '../config/backup-status.json');
if (fs.existsSync(backupStatusPath)) {
  try {
    backupStatus = JSON.parse(fs.readFileSync(backupStatusPath, 'utf8'));
  } catch (e) {}
}

function salvarBackupStatus() {
  try {
    fs.writeFileSync(backupStatusPath, JSON.stringify(backupStatus, null, 2));
  } catch (e) {}
}

// Verificar se backup é necessário (a cada 3 dias)
function verificarBackupNecessario() {
  if (!backupStatus.ultimoBackup) return true;
  
  const ultimo = new Date(backupStatus.ultimoBackup);
  const agora = new Date();
  const diffDias = Math.floor((agora.getTime() - ultimo.getTime()) / (1000 * 60 * 60 * 24));
  
  return diffDias >= 3;
}

// Realizar backup automático
async function realizarBackupAutomatico() {
  if (!dbConnected) return { sucesso: false, erro: 'Base de dados não conectada' };
  
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const nomeFicheiro = `backup-auto-${timestamp}.json`;
    const caminho = path.join(BACKUP_DIR, nomeFicheiro);
    
    // Obter todos os dados
    const [utilizadores, fornecedores, faturas, notasCredito] = await Promise.all([
      pool.query('SELECT * FROM utilizadores'),
      pool.query('SELECT * FROM fornecedores'),
      pool.query('SELECT * FROM faturas'),
      pool.query('SELECT * FROM notas_credito'),
    ]);
    
    const backup = {
      versao: '1.0.0',
      data: new Date().toISOString(),
      tipo: 'automatico',
      dados: {
        utilizadores: utilizadores.rows,
        fornecedores: fornecedores.rows,
        faturas: faturas.rows,
        notasCredito: notasCredito.rows,
      },
    };
    
    fs.writeFileSync(caminho, JSON.stringify(backup, null, 2));
    
    // Atualizar estado
    backupStatus.ultimoBackup = new Date().toISOString();
    backupStatus.proximoBackup = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
    backupStatus.backupPendente = false;
    salvarBackupStatus();
    
    console.log('✅ Backup automático realizado:', nomeFicheiro);
    return { sucesso: true, ficheiro: nomeFicheiro };
  } catch (err) {
    console.error('❌ Erro no backup automático:', err);
    return { sucesso: false, erro: err.message };
  }
}

// Verificar backup a cada hora
setInterval(async () => {
  if (verificarBackupNecessario()) {
    backupStatus.backupPendente = true;
    salvarBackupStatus();
  }
}, 60 * 60 * 1000);

// ==================== WEBAUTHN CONFIG ====================
const rpName = 'Meu Super Pro';
const rpID = 'localhost';
const origin = `http://localhost:${PORT}`;

const webauthnCredentials = new Map();
const webauthnChallenges = new Map();

// ==================== CERTIFICADOS DIGITAIS ====================
const certificadosPath = path.join(__dirname, '../certificados');
if (!fs.existsSync(certificadosPath)) {
  fs.mkdirSync(certificadosPath, { recursive: true });
}

function gerarCertificadoTeste() {
  const keys = forge.pki.rsa.generateKeyPair(2048);
  const cert = forge.pki.createCertificate();
  
  cert.publicKey = keys.publicKey;
  cert.serialNumber = '01';
  cert.validity.notBefore = new Date();
  cert.validity.notAfter = new Date();
  cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
  
  const attrs = [
    { name: 'commonName', value: 'Meu Super Pro' },
    { name: 'countryName', value: 'PT' },
    { name: 'stateOrProvinceName', value: 'Lisboa' },
    { name: 'localityName', value: 'Lisboa' },
    { name: 'organizationName', value: 'Meu Super Pro Lda' },
    { name: 'organizationalUnitName', value: 'Gestao de Faturas' },
  ];
  
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.sign(keys.privateKey);
  
  const certPem = forge.pki.certificateToPem(cert);
  const keyPem = forge.pki.privateKeyToPem(keys.privateKey);
  
  fs.writeFileSync(path.join(certificadosPath, 'teste_cert.pem'), certPem);
  fs.writeFileSync(path.join(certificadosPath, 'teste_key.pem'), keyPem);
  
  return { cert: certPem, key: keyPem };
}

function assinarFatura(dadosFatura, certificadoPath, chavePath) {
  try {
    const certPem = fs.readFileSync(certificadoPath, 'utf8');
    const keyPem = fs.readFileSync(chavePath, 'utf8');
    
    const cert = forge.pki.certificateFromPem(certPem);
    const privateKey = forge.pki.privateKeyFromPem(keyPem);
    
    const dadosString = JSON.stringify(dadosFatura);
    const md = forge.md.sha256.create();
    md.update(dadosString, 'utf8');
    
    const assinatura = privateKey.sign(md);
    const assinaturaBase64 = forge.util.encode64(assinatura);
    
    return {
      sucesso: true,
      assinatura: assinaturaBase64,
      certificado: certPem,
      dataAssinatura: new Date().toISOString(),
      algoritmo: 'SHA256withRSA',
    };
  } catch (err) {
    return { sucesso: false, erro: err.message };
  }
}

// ==================== ROTAS API ====================

// Health check
app.get('/api/health', async (req, res) => {
  const dbStatus = await testConnection();
  res.json({
    status: dbStatus ? 'ok' : 'error',
    database: dbStatus ? 'connected' : 'disconnected',
    backup: backupStatus,
    timestamp: new Date().toISOString(),
  });
});

// ==================== BACKUP ENDPOINTS ====================

// Verificar estado do backup
app.get('/api/backup/status', (req, res) => {
  res.json({
    ...backupStatus,
    necessario: verificarBackupNecessario(),
  });
});

// Realizar backup manual
app.post('/api/backup/realizar', async (req, res) => {
  const resultado = await realizarBackupAutomatico();
  res.json(resultado);
});

// Listar backups
app.get('/api/backup/listar', (req, res) => {
  try {
    const ficheiros = fs.readdirSync(BACKUP_DIR)
      .filter(f => f.endsWith('.json'))
      .map(f => {
        const stats = fs.statSync(path.join(BACKUP_DIR, f));
        return {
          nome: f,
          data: stats.mtime,
          tamanho: stats.size,
        };
      })
      .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
    
    res.json(ficheiros);
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

// Exportar backup
app.get('/api/backup/export', async (req, res) => {
  if (!dbConnected) {
    return res.status(503).json({ erro: 'Base de dados não conectada' });
  }
  
  try {
    const [utilizadores, fornecedores, faturas, notasCredito] = await Promise.all([
      pool.query('SELECT * FROM utilizadores'),
      pool.query('SELECT * FROM fornecedores'),
      pool.query('SELECT * FROM faturas'),
      pool.query('SELECT * FROM notas_credito'),
    ]);
    
    const backup = {
      versao: '1.0.0',
      data: new Date().toISOString(),
      tipo: 'manual',
      dados: {
        utilizadores: utilizadores.rows,
        fornecedores: fornecedores.rows,
        faturas: faturas.rows,
        notasCredito: notasCredito.rows,
      },
    };
    
    res.json(backup);
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

// Importar backup
app.post('/api/backup/import', async (req, res) => {
  if (!dbConnected) {
    return res.status(503).json({ erro: 'Base de dados não conectada' });
  }
  
  const { dados } = req.body;
  
  try {
    await pool.query('BEGIN');
    
    await pool.query('DELETE FROM notas_credito');
    await pool.query('DELETE FROM faturas');
    await pool.query('DELETE FROM fornecedores');
    await pool.query('DELETE FROM utilizadores WHERE id != $1', ['00000000-0000-0000-0000-000000000000']);
    
    for (const u of dados.utilizadores) {
      if (u.id !== '00000000-0000-0000-0000-000000000000') {
        await pool.query(
          'INSERT INTO utilizadores (id, nome, email, password_hash, is_admin, created_at) VALUES ($1, $2, $3, $4, $5, $6)',
          [u.id, u.nome, u.email, u.password_hash, u.is_admin, u.created_at]
        );
      }
    }
    
    for (const f of dados.fornecedores) {
      await pool.query(
        'INSERT INTO fornecedores (id, nome, nif, morada, telefone, email, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [f.id, f.nome, f.nif, f.morada, f.telefone, f.email, f.created_at]
      );
    }
    
    for (const f of dados.faturas) {
      await pool.query(
        'INSERT INTO faturas (id, numero_fatura, fornecedor_id, valor, data_emissao, data_vencimento, pago, forma_pagamento, data_pagamento, funcionario_id, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)',
        [f.id, f.numero_fatura, f.fornecedor_id, f.valor, f.data_emissao, f.data_vencimento, f.pago, f.forma_pagamento, f.data_pagamento, f.funcionario_id, f.created_at]
      );
    }
    
    for (const nc of dados.notasCredito) {
      await pool.query(
        'INSERT INTO notas_credito (id, numero_nota, fornecedor_id, fatura_id, valor, data, utilizada, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
        [nc.id, nc.numero_nota, nc.fornecedor_id, nc.fatura_id, nc.valor, nc.data, nc.utilizada, nc.created_at]
      );
    }
    
    await pool.query('COMMIT');
    
    res.json({ sucesso: true, mensagem: 'Backup restaurado com sucesso' });
  } catch (err) {
    await pool.query('ROLLBACK');
    res.status(500).json({ erro: err.message });
  }
});

// ==================== WEBAUTHN ENDPOINTS ====================

app.post('/api/webauthn/register/begin', async (req, res) => {
  const { userId, userName } = req.body;
  
  const options = await generateRegistrationOptions({
    rpName,
    rpID,
    userID: Buffer.from(userId),
    userName,
    attestationType: 'none',
    authenticatorSelection: {
      residentKey: 'preferred',
      userVerification: 'preferred',
      authenticatorAttachment: 'platform',
    },
  });
  
  webauthnChallenges.set(userId, options.challenge);
  res.json(options);
});

app.post('/api/webauthn/register/finish', async (req, res) => {
  const { userId, response } = req.body;
  
  const expectedChallenge = webauthnChallenges.get(userId);
  if (!expectedChallenge) {
    return res.status(400).json({ erro: 'Challenge não encontrado' });
  }
  
  try {
    const verification = await verifyRegistrationResponse({
      response,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
    });
    
    if (verification.verified) {
      webauthnCredentials.set(userId, {
        credentialID: verification.registrationInfo?.credentialID,
        credentialPublicKey: verification.registrationInfo?.credentialPublicKey,
        counter: verification.registrationInfo?.counter,
      });
      webauthnChallenges.delete(userId);
      
      res.json({ sucesso: true, verified: true });
    } else {
      res.status(400).json({ erro: 'Verificação falhou' });
    }
  } catch (err) {
    res.status(400).json({ erro: err.message });
  }
});

app.post('/api/webauthn/authenticate/begin', async (req, res) => {
  const { userId } = req.body;
  
  const credential = webauthnCredentials.get(userId);
  const allowCredentials = credential ? [{
    id: credential.credentialID,
    type: 'public-key',
  }] : [];
  
  const options = await generateAuthenticationOptions({
    rpID,
    allowCredentials,
    userVerification: 'preferred',
  });
  
  webauthnChallenges.set(userId, options.challenge);
  res.json(options);
});

app.post('/api/webauthn/authenticate/finish', async (req, res) => {
  const { userId, response } = req.body;
  
  const expectedChallenge = webauthnChallenges.get(userId);
  if (!expectedChallenge) {
    return res.status(400).json({ erro: 'Challenge não encontrado' });
  }
  
  const credential = webauthnCredentials.get(userId);
  if (!credential) {
    return res.status(400).json({ erro: 'Credencial não encontrada' });
  }
  
  try {
    const verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      authenticator: credential,
    });
    
    if (verification.verified) {
      credential.counter = verification.authenticationInfo?.newCounter;
      webauthnChallenges.delete(userId);
      res.json({ sucesso: true, verified: true });
    } else {
      res.status(400).json({ erro: 'Verificação falhou' });
    }
  } catch (err) {
    res.status(400).json({ erro: err.message });
  }
});

app.get('/api/webauthn/has-credential/:userId', (req, res) => {
  const { userId } = req.params;
  res.json({ hasCredential: webauthnCredentials.has(userId) });
});

// ==================== CERTIFICADOS ENDPOINTS ====================

app.get('/api/certificados', (req, res) => {
  try {
    const certificados = [];
    
    if (fs.existsSync(certificadosPath)) {
      const files = fs.readdirSync(certificadosPath);
      
      files.forEach(file => {
        if (file.endsWith('_cert.pem')) {
          const nome = file.replace('_cert.pem', '');
          const certPath = path.join(certificadosPath, file);
          
          try {
            const certPem = fs.readFileSync(certPath, 'utf8');
            const cert = forge.pki.certificateFromPem(certPem);
            
            certificados.push({
              nome,
              subject: cert.subject.getField('CN')?.value || 'Desconhecido',
              issuer: cert.issuer.getField('CN')?.value || 'Desconhecido',
              validoDe: cert.validity.notBefore,
              validoAte: cert.validity.notAfter,
              arquivo: file,
            });
          } catch (e) {}
        }
      });
    }
    
    res.json(certificados);
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

app.post('/api/certificados/assinar', (req, res) => {
  const { dadosFatura, certificadoNome } = req.body;
  
  const certPath = path.join(certificadosPath, `${certificadoNome}_cert.pem`);
  const keyPath = path.join(certificadosPath, `${certificadoNome}_key.pem`);
  
  if (!fs.existsSync(certPath) || !fs.existsSync(keyPath)) {
    return res.status(404).json({ erro: 'Certificado não encontrado' });
  }
  
  const resultado = assinarFatura(dadosFatura, certPath, keyPath);
  res.json(resultado);
});

app.post('/api/certificados/gerar-teste', (req, res) => {
  try {
    gerarCertificadoTeste();
    res.json({ sucesso: true, mensagem: 'Certificado de teste gerado' });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

// ==================== UTILIZADORES ENDPOINTS ====================

app.post('/api/auth/login', async (req, res) => {
  const { nome, password } = req.body;
  
  if (!dbConnected) {
    return res.status(503).json({ erro: 'Base de dados não conectada' });
  }
  
  try {
    const result = await pool.query('SELECT * FROM utilizadores WHERE nome = $1', [nome]);
    
    if (result.rows.length === 0) {
      return res.status(401).json({ erro: 'Utilizador não encontrado' });
    }
    
    const user = result.rows[0];
    
    if (user.password_hash) {
      const validPassword = await bcrypt.compare(password, user.password_hash);
      if (!validPassword) {
        return res.status(401).json({ erro: 'Password incorreta' });
      }
    }
    
    await pool.query(
      'INSERT INTO auditoria (utilizador_id, acao, detalhes) VALUES ($1, $2, $3)',
      [user.id, 'LOGIN', JSON.stringify({ metodo: 'password' })]
    );
    
    res.json({
      sucesso: true,
      utilizador: {
        id: user.id,
        nome: user.nome,
        isAdmin: user.is_admin,
        webauthnEnabled: user.webauthn_enabled,
      },
    });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

app.get('/api/utilizadores', async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
  
  try {
    const result = await pool.query('SELECT id, nome, email, is_admin, webauthn_enabled, created_at FROM utilizadores ORDER BY nome');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

app.post('/api/utilizadores', async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
  
  const { nome, email, password, isAdmin } = req.body;
  
  try {
    const passwordHash = password ? await bcrypt.hash(password, 10) : null;
    
    const result = await pool.query(
      'INSERT INTO utilizadores (nome, email, password_hash, is_admin) VALUES ($1, $2, $3, $4) RETURNING id, nome, email, is_admin',
      [nome, email, passwordHash, isAdmin || false]
    );
    
    res.json({ sucesso: true, utilizador: result.rows[0] });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

// ==================== FORNECEDORES ENDPOINTS ====================

app.get('/api/fornecedores', async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
  
  try {
    const result = await pool.query('SELECT * FROM fornecedores ORDER BY nome');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

app.post('/api/fornecedores', async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
  
  const { nome, nif, morada, telefone, email } = req.body;
  
  try {
    const result = await pool.query(
      'INSERT INTO fornecedores (nome, nif, morada, telefone, email) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [nome, nif, morada, telefone, email]
    );
    
    res.json({ sucesso: true, fornecedor: result.rows[0] });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

app.delete('/api/fornecedores/:id', async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
  
  const { id } = req.params;
  
  try {
    await pool.query('DELETE FROM fornecedores WHERE id = $1', [id]);
    res.json({ sucesso: true });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

// ==================== FATURAS ENDPOINTS ====================

// Verificar se fatura existe
app.get('/api/faturas/verificar/:fornecedorId/:numero', async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
  
  const { fornecedorId, numero } = req.params;
  
  try {
    const result = await pool.query(
      'SELECT id FROM faturas WHERE fornecedor_id = $1 AND LOWER(numero_fatura) = LOWER($2)',
      [fornecedorId, numero]
    );
    
    res.json({ existe: result.rows.length > 0 });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

app.get('/api/faturas', async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
  
  const { fornecedorId, mes, ano, estado } = req.query;
  
  let query = `
    SELECT f.*, fn.nome as fornecedor_nome 
    FROM faturas f 
    JOIN fornecedores fn ON f.fornecedor_id = fn.id
    WHERE 1=1
  `;
  const params = [];
  let paramCount = 0;
  
  if (fornecedorId) {
    paramCount++;
    query += ` AND f.fornecedor_id = $${paramCount}`;
    params.push(fornecedorId);
  }
  
  if (mes !== undefined && ano) {
    paramCount++;
    query += ` AND EXTRACT(MONTH FROM f.data_emissao) = $${paramCount}`;
    params.push(parseInt(mes) + 1);
    
    paramCount++;
    query += ` AND EXTRACT(YEAR FROM f.data_emissao) = $${paramCount}`;
    params.push(parseInt(ano));
  }
  
  if (estado === 'pagas') {
    query += ` AND f.pago = TRUE`;
  } else if (estado === 'pendentes') {
    query += ` AND f.pago = FALSE`;
  }
  
  query += ` ORDER BY f.data_emissao DESC`;
  
  try {
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

app.post('/api/faturas', async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
  
  const {
    numeroFatura,
    fornecedorId,
    valor,
    dataEmissao,
    dataVencimento,
    pago,
    formaPagamento,
    funcionarioId,
  } = req.body;
  
  try {
    // Verificar se já existe fatura com mesmo número para este fornecedor
    const existe = await pool.query(
      'SELECT id FROM faturas WHERE fornecedor_id = $1 AND LOWER(numero_fatura) = LOWER($2)',
      [fornecedorId, numeroFatura]
    );
    
    if (existe.rows.length > 0) {
      return res.status(400).json({ 
        erro: 'FATURA_DUPLICADA',
        mensagem: `Já existe uma fatura com o número "${numeroFatura}" para este fornecedor.` 
      });
    }
    
    const result = await pool.query(
      `INSERT INTO faturas 
       (numero_fatura, fornecedor_id, valor, data_emissao, data_vencimento, pago, forma_pagamento, data_pagamento, funcionario_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) 
       RETURNING *`,
      [
        numeroFatura,
        fornecedorId,
        valor,
        dataEmissao || new Date(),
        dataVencimento,
        pago || false,
        formaPagamento,
        pago ? new Date() : null,
        funcionarioId,
      ]
    );
    
    res.json({ sucesso: true, fatura: result.rows[0] });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

// Obter notas de crédito disponíveis para um fornecedor
app.get('/api/faturas/notas-credito-disponiveis/:fornecedorId', async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
  
  const { fornecedorId } = req.params;
  
  try {
    const result = await pool.query(
      `SELECT * FROM notas_credito 
       WHERE fornecedor_id = $1 AND utilizada = FALSE 
       ORDER BY data DESC`,
      [fornecedorId]
    );
    
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

// Pagar fatura com notas de crédito
app.put('/api/faturas/:id/pagar', async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
  
  const { id } = req.params;
  const { formaPagamento, notasCreditoIds } = req.body;
  
  try {
    await pool.query('BEGIN');
    
    // Marcar fatura como paga
    const result = await pool.query(
      'UPDATE faturas SET pago = TRUE, forma_pagamento = $1, data_pagamento = CURRENT_DATE WHERE id = $2 RETURNING *',
      [formaPagamento, id]
    );
    
    // Marcar notas de crédito como utilizadas
    if (notasCreditoIds && notasCreditoIds.length > 0) {
      for (const notaId of notasCreditoIds) {
        await pool.query(
          'UPDATE notas_credito SET utilizada = TRUE, fatura_id = $1 WHERE id = $2',
          [id, notaId]
        );
      }
    }
    
    await pool.query('COMMIT');
    
    res.json({ sucesso: true, fatura: result.rows[0] });
  } catch (err) {
    await pool.query('ROLLBACK');
    res.status(500).json({ erro: err.message });
  }
});

app.delete('/api/faturas/:id', async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
  
  const { id } = req.params;
  
  try {
    // Verificar se a fatura existe
    const fatura = await pool.query('SELECT numero_fatura FROM faturas WHERE id = $1', [id]);
    
    if (fatura.rows.length === 0) {
      return res.status(404).json({ erro: 'Fatura não encontrada' });
    }
    
    // Libertar notas de crédito associadas
    await pool.query(
      'UPDATE notas_credito SET utilizada = FALSE, fatura_id = NULL WHERE fatura_id = $1',
      [id]
    );
    
    await pool.query('DELETE FROM faturas WHERE id = $1', [id]);
    
    res.json({ 
      sucesso: true, 
      mensagem: `Fatura ${fatura.rows[0].numero_fatura} apagada com sucesso` 
    });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

// ==================== NOTAS DE CRÉDITO ENDPOINTS ====================

// Verificar se nota de crédito existe
app.get('/api/notas-credito/verificar/:fornecedorId/:numero', async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
  
  const { fornecedorId, numero } = req.params;
  
  try {
    const result = await pool.query(
      'SELECT id FROM notas_credito WHERE fornecedor_id = $1 AND LOWER(numero_nota) = LOWER($2)',
      [fornecedorId, numero]
    );
    
    res.json({ existe: result.rows.length > 0 });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

app.get('/api/notas-credito', async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
  
  try {
    const result = await pool.query(
      `SELECT nc.*, fn.nome as fornecedor_nome 
       FROM notas_credito nc 
       JOIN fornecedores fn ON nc.fornecedor_id = fn.id 
       ORDER BY nc.data DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

app.post('/api/notas-credito', async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
  
  const { numeroNota, fornecedorId, valor, data } = req.body;
  
  try {
    // Verificar se já existe nota de crédito com mesmo número para este fornecedor
    const existe = await pool.query(
      'SELECT id FROM notas_credito WHERE fornecedor_id = $1 AND LOWER(numero_nota) = LOWER($2)',
      [fornecedorId, numeroNota]
    );
    
    if (existe.rows.length > 0) {
      return res.status(400).json({ 
        erro: 'NOTA_DUPLICADA',
        mensagem: `Já existe uma nota de crédito com o número "${numeroNota}" para este fornecedor.` 
      });
    }
    
    const result = await pool.query(
      'INSERT INTO notas_credito (numero_nota, fornecedor_id, valor, data) VALUES ($1, $2, $3, $4) RETURNING *',
      [numeroNota, fornecedorId, valor, data || new Date()]
    );
    
    res.json({ sucesso: true, notaCredito: result.rows[0] });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

app.delete('/api/notas-credito/:id', async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
  
  const { id } = req.params;
  
  try {
    // Verificar se a nota existe
    const nota = await pool.query('SELECT numero_nota, utilizada FROM notas_credito WHERE id = $1', [id]);
    
    if (nota.rows.length === 0) {
      return res.status(404).json({ erro: 'Nota de crédito não encontrada' });
    }
    
    if (nota.rows[0].utilizada) {
      return res.status(400).json({ 
        erro: 'NOTA_UTILIZADA',
        mensagem: 'Não é possível apagar uma nota de crédito já utilizada.' 
      });
    }
    
    await pool.query('DELETE FROM notas_credito WHERE id = $1', [id]);
    
    res.json({ 
      sucesso: true, 
      mensagem: `Nota de crédito ${nota.rows[0].numero_nota} apagada com sucesso` 
    });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

// ==================== RELATÓRIOS ENDPOINTS ====================

app.get('/api/relatorios/avenca-fornecedor', async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
  
  const { fornecedorId, mes, ano, estado } = req.query;
  
  if (!fornecedorId) {
    return res.status(400).json({ erro: 'fornecedorId é obrigatório' });
  }
  
  try {
    // Obter faturas
    let query = `
      SELECT f.*, fn.nome as fornecedor_nome 
      FROM faturas f 
      JOIN fornecedores fn ON f.fornecedor_id = fn.id
      WHERE f.fornecedor_id = $1 
      AND EXTRACT(MONTH FROM f.data_emissao) = $2 
      AND EXTRACT(YEAR FROM f.data_emissao) = $3
    `;
    
    if (estado === 'pagas') {
      query += ` AND f.pago = TRUE`;
    } else if (estado === 'pendentes') {
      query += ` AND f.pago = FALSE`;
    }
    
    query += ` ORDER BY f.data_emissao`;
    
    const faturasResult = await pool.query(query, [
      fornecedorId,
      parseInt(mes) + 1,
      parseInt(ano),
    ]);
    
    // Obter notas de crédito disponíveis do fornecedor
    const notasResult = await pool.query(
      `SELECT * FROM notas_credito 
       WHERE fornecedor_id = $1 AND utilizada = FALSE`,
      [fornecedorId]
    );
    
    const faturas = faturasResult.rows;
    const notasCredito = notasResult.rows;
    
    // Calcular totais
    const totalFaturas = faturas.length;
    const total = faturas.reduce((acc, f) => acc + parseFloat(f.valor), 0);
    const totalPago = faturas.filter(f => f.pago).reduce((acc, f) => acc + parseFloat(f.valor), 0);
    const totalNotasCredito = notasCredito.reduce((acc, nc) => acc + parseFloat(nc.valor), 0);
    const totalPendente = total - totalPago;
    const totalPendenteComAbate = Math.max(0, totalPendente - totalNotasCredito);
    
    res.json({
      faturas,
      notasCredito,
      resumo: {
        totalFaturas,
        total,
        totalPago,
        totalNotasCredito,
        totalPendente,
        totalPendenteComAbate,
      },
    });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

app.get('/api/relatorios/avenca-geral', async (req, res) => {
  if (!dbConnected) return res.status(503).json({ erro: 'Base de dados não conectada' });
  
  const { mes, ano, estado } = req.query;
  
  try {
    let query = `
      SELECT f.*, fn.nome as fornecedor_nome 
      FROM faturas f 
      JOIN fornecedores fn ON f.fornecedor_id = fn.id
      WHERE EXTRACT(MONTH FROM f.data_emissao) = $1 
      AND EXTRACT(YEAR FROM f.data_emissao) = $2
    `;
    
    if (estado === 'pagas') {
      query += ` AND f.pago = TRUE`;
    } else if (estado === 'pendentes') {
      query += ` AND f.pago = FALSE`;
    }
    
    query += ` ORDER BY fn.nome, f.data_emissao`;
    
    const result = await pool.query(query, [parseInt(mes) + 1, parseInt(ano)]);
    
    const total = result.rows.reduce((acc, f) => acc + parseFloat(f.valor), 0);
    const totalPago = result.rows.filter(f => f.pago).reduce((acc, f) => acc + parseFloat(f.valor), 0);
    const totalPendente = total - totalPago;
    
    // Agrupar por fornecedor
    const porFornecedor = {};
    result.rows.forEach(f => {
      if (!porFornecedor[f.fornecedor_nome]) {
        porFornecedor[f.fornecedor_nome] = {
          faturas: [],
          total: 0,
        };
      }
      porFornecedor[f.fornecedor_nome].faturas.push(f);
      porFornecedor[f.fornecedor_nome].total += parseFloat(f.valor);
    });
    
    res.json({
      faturas: result.rows,
      porFornecedor,
      resumo: {
        totalFaturas: result.rows.length,
        total,
        totalPago,
        totalPendente,
      },
    });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

// ==================== CONFIGURAÇÃO ====================

app.get('/api/config/database', (req, res) => {
  res.json({
    host: dbConfig.host,
    port: dbConfig.port,
    database: dbConfig.database,
    user: dbConfig.user,
  });
});

app.post('/api/config/database', async (req, res) => {
  const { host, port, database, user, password } = req.body;
  
  if (!host || !port || !database || !user || !password) {
    return res.status(400).json({ erro: 'Todos os campos são obrigatórios' });
  }
  
  const testPool = new Pool({
    host, port, database, user, password,
    connectionTimeoutMillis: 5000,
  });
  
  try {
    const client = await testPool.connect();
    await client.query('SELECT NOW()');
    client.release();
    await testPool.end();
    
    dbConfig = { host, port: parseInt(port), database, user, password };
    
    const configDir = path.dirname(configPath);
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }
    fs.writeFileSync(configPath, JSON.stringify(dbConfig, null, 2));
    
    if (pool) {
      await pool.end();
      pool = null;
    }
    
    await testConnection();
    
    res.json({ sucesso: true, mensagem: 'Configuração guardada com sucesso' });
  } catch (err) {
    await testPool.end();
    res.status(400).json({ erro: 'Erro ao conectar: ' + err.message });
  }
});

// ==================== SERVE FRONTEND ====================

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../dist/index.html'));
});

// ==================== START SERVER ====================

async function startServer() {
  await testConnection();
  
  const testCertPath = path.join(certificadosPath, 'teste_cert.pem');
  if (!fs.existsSync(testCertPath)) {
    gerarCertificadoTeste();
  }
  
  app.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║           🏪 MEU SUPER PRO - Servidor Iniciado               ║
║                                                              ║
╠══════════════════════════════════════════════════════════════╣
║  📡 API: http://localhost:${PORT}                             ║
║  🗄️  PostgreSQL: ${dbConnected ? '✅ Conectado' : '❌ Desconectado'}                    ║
║  🔐 WebAuthn: Ativo                                          ║
║  💾 Backup Auto: ${verificarBackupNecessario() ? '⚠️ Pendente' : '✅ OK'}              ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝
    `);
  });
}

startServer();

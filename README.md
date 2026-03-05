# 🏪 Meu Super Pro

Sistema profissional de gestão de faturas com **PostgreSQL local**, **WebAuthn** para autenticação sem passwords e **certificados digitais** para assinatura de faturas conforme a legislação portuguesa.

## ✨ Funcionalidades

- 🔐 **WebAuthn** - Autenticação biométrica (impressão digital, Face ID, Windows Hello, chaves de segurança)
- 🔑 **Password tradicional** - Opção de login com password
- 🗄️ **PostgreSQL Local** - Base de dados local segura
- 📜 **Certificados Digitais** - Assinatura de faturas conforme DL 363/2010
- 📝 **Gestão de Faturas** - Criar, editar, pagar e consultar faturas
- 🏢 **Fornecedores** - Gestão completa de fornecedores
- 📄 **Notas de Crédito** - Controle de notas de crédito
- 📊 **Relatórios** - Avenças por fornecedor e gerais
- 💾 **Backup/Restore** - Exportar e importar dados
- 👥 **Multi-utilizador** - Com controlo de permissões
- 🔒 **Auditoria** - Logs de todas as operações

## 🚀 Instalação Rápida

### 1. Pré-requisitos

- **Node.js** 18+ - [Download](https://nodejs.org/)
- **PostgreSQL** 12+ - [Download](https://www.postgresql.org/download/)

### 2. Instalação

1. **Extraia** o ficheiro ZIP para uma pasta

2. **Execute** o ficheiro `Iniciar-MeuSuperPro.bat` (duplo clique)

3. **Configure** o PostgreSQL na primeira execução:
   - Host: `localhost`
   - Porta: `5432`
   - Base de dados: `meusuperpro`
   - Utilizador: `postgres`
   - Password: *(a sua password do PostgreSQL)*

4. **Aceda** à aplicação em: http://localhost:3001

### 3. Login Padrão

- **Utilizador:** Admin
- **Password:** admin123

## 🔧 Configuração Manual

Se preferir configurar manualmente:

```bash
# Instalar dependências
npm install

# Configurar base de dados
node scripts/setup-database.js

# Iniciar servidor
npm run server

# Em outro terminal, iniciar frontend (desenvolvimento)
npm run dev
```

## 🔐 WebAuthn - Autenticação sem Password

### Registar Credencial Biométrica

1. Faça login com password
2. Vá a **Configurações** → **Gestão de Utilizadores**
3. Clique em **Registar Nova Credencial**
4. Siga as instruções do seu dispositivo:
   - **Windows:** Windows Hello (PIN, facial ou digital)
   - **Mac:** Touch ID
   - **Android:** Impressão digital ou reconhecimento facial
   - **iPhone:** Face ID ou Touch ID
   - **Chave de segurança:** YubiKey, etc.

### Login com WebAuthn

1. Na tela de login, clique em **"Entrar com Biometria/Chave"**
2. Selecione o utilizador
3. Autentique-se com o método biométrico configurado

## 📜 Certificados Digitais

### Gerar Certificado de Teste

1. Vá a **Certificados**
2. Clique em **"Gerar Certificado de Teste"**
3. O certificado será criado automaticamente

### Assinar Fatura

1. Vá a **Certificados** → **Assinar Fatura**
2. Selecione a fatura
3. Selecione o certificado
4. Clique em **"Assinar Fatura Digitalmente"**

### Certificados Qualificados (Produção)

Para assinaturas legalmente válidas em Portugal, utilize:

- 🪪 **Cartão de Cidadão**
- 📇 **Chave Móvel Digital**
- 🔐 **Certificados de entidades certificadoras acreditadas**

Contacte as entidades certificadoras:
- [SCE](https://www.sce.pt)
- [Multicert](https://www.multicert.com)
- [Digidentity](https://www.digidentity.eu)

## 📁 Estrutura do Projeto

```
meu-super-pro/
├── config/                 # Configurações
│   └── database.json      # Configuração do PostgreSQL
├── server/                # Backend Node.js
│   └── index.js          # API REST + WebAuthn + Certificados
├── src/                   # Frontend React
│   ├── components/       # Componentes React
│   ├── hooks/            # Hooks personalizados
│   ├── types/            # Tipos TypeScript
│   └── App.tsx           # Aplicação principal
├── scripts/              # Scripts de utilidade
│   └── setup-database.js # Configuração inicial
├── certificados/         # Certificados digitais
├── Iniciar-MeuSuperPro.bat  # Atalho para iniciar
└── README.md
```

## 🔌 API Endpoints

### Autenticação
- `POST /api/auth/login` - Login com password
- `POST /api/webauthn/register/begin` - Iniciar registo WebAuthn
- `POST /api/webauthn/register/finish` - Finalizar registo WebAuthn
- `POST /api/webauthn/authenticate/begin` - Iniciar autenticação WebAuthn
- `POST /api/webauthn/authenticate/finish` - Finalizar autenticação WebAuthn

### Faturas
- `GET /api/faturas` - Listar faturas
- `POST /api/faturas` - Criar fatura
- `PUT /api/faturas/:id/pagar` - Marcar como paga
- `DELETE /api/faturas/:id` - Apagar fatura

### Certificados
- `GET /api/certificados` - Listar certificados
- `POST /api/certificados/assinar` - Assinar fatura
- `POST /api/certificados/gerar-teste` - Gerar certificado de teste

### Backup
- `GET /api/backup/export` - Exportar backup
- `POST /api/backup/import` - Importar backup

## 🛡️ Segurança

- ✅ **Dados locais** - PostgreSQL na máquina local
- ✅ **Criptografia** - Senhas com bcrypt
- ✅ **WebAuthn** - Autenticação sem passwords (FIDO2)
- ✅ **Assinaturas digitais** - RSA-SHA256
- ✅ **Auditoria** - Logs de todas as operações
- ✅ **CSP** - Content Security Policy ativo
- ✅ **Sanitização** - Proteção contra XSS

## 📋 Requisitos do Sistema

| Componente | Mínimo | Recomendado |
|------------|--------|-------------|
| Node.js | 18.x | 20.x LTS |
| PostgreSQL | 12.x | 15.x |
| RAM | 2 GB | 4 GB |
| Disco | 500 MB | 1 GB |
| SO | Windows 10 | Windows 11 |

## 🐛 Resolução de Problemas

### "PostgreSQL não conectado"

1. Verifique se o serviço PostgreSQL está em execução:
   ```cmd
   sc query postgresql
   ```

2. Inicie o serviço:
   ```cmd
   net start postgresql
   ```

3. Verifique as credenciais no ficheiro `config/database.json`

### "Porta 3001 em uso"

1. Encerre o processo que está a usar a porta:
   ```cmd
   netstat -ano | findstr :3001
   taskkill /PID <PID> /F
   ```

2. Ou altere a porta no ficheiro `server/index.js`

### "WebAuthn não funciona"

1. Use Chrome, Edge, Safari ou Firefox atualizado
2. Verifique se o dispositivo suporta biometria
3. Para Windows Hello: Configure-o primeiro nas Definições do Windows

## 📄 Licença

MIT License - Uso livre para fins pessoais e comerciais.

## 🤝 Suporte

Para questões ou sugestões, contacte:
- 📧 Email: suporte@meusuper.pro
- 🌐 Website: https://meusuper.pro

---

<p align="center">
  <strong>Meu Super Pro</strong> - Gestão de Faturas com Segurança Avançada<br>
  🔒 PostgreSQL Local | 🔐 WebAuthn | 📜 Certificados Digitais
</p>

// Tipos principais da aplicação

export interface Utilizador {
  id: string;
  nome: string;
  email?: string;
  is_admin: boolean;
  webauthn_enabled: boolean;
  created_at: string;
}

export interface Fornecedor {
  id: string;
  nome: string;
  nif?: string;
  morada?: string;
  telefone?: string;
  email?: string;
  created_at: string;
}

export interface Fatura {
  id: string;
  numero_fatura: string;
  fornecedor_id: string;
  fornecedor_nome?: string;
  valor: number;
  data_emissao: string;
  data_vencimento?: string;
  pago: boolean;
  forma_pagamento?: string;
  data_pagamento?: string;
  funcionario_id?: string;
  funcionario_nome?: string;
  assinatura_digital?: string;
  certificado_assinatura?: string;
  created_at: string;
}

export interface NotaCredito {
  id: string;
  numero_nota: string;
  fornecedor_id: string;
  fornecedor_nome?: string;
  fatura_id?: string;
  valor: number;
  data: string;
  utilizada: boolean;
  created_at: string;
}

export interface AuditoriaLog {
  id: string;
  utilizador_id?: string;
  utilizador_nome?: string;
  acao: string;
  detalhes?: any;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

export interface Certificado {
  nome: string;
  subject: string;
  issuer: string;
  validoDe: string;
  validoAte: string;
  arquivo: string;
}

export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
}

export interface AppState {
  utilizadorAtual: Utilizador | null;
  dbConnected: boolean;
  isLoading: boolean;
  error: string | null;
}


export enum UserRole {
  ADMIN = 'admin',
  CAIXA = 'caixa'
}

export type DocumentType = 'VD' | 'FATURA' | 'COTACAO' | 'GUIA';
export type PrinterType = 'pos-80mm' | 'a4';

export interface PrinterDevice {
  id: string;
  name: string;
  type: PrinterType;
  connection: 'usb' | 'network' | 'bluetooth';
  status: 'online' | 'offline';
}

export interface User {
  id: string;
  nome: string;
  email: string;
  role: UserRole;
  ativo: boolean;
  created_at: string;
  pin?: string;
}

export interface Customer {
  id: string;
  nome: string;
  nuit: string;
  endereco: string;
  telefone: string;
}

export interface PharmacySettings {
  nome: string;
  nuit: string;
  endereco: string;
  telefone: string;
  iva_rate: number;
  selected_printer_id: string;
  footer_msg: string;
  cloud_sync: boolean;
}

export interface Product {
  id: string;
  nome: string;
  codigo_barras: string;
  categoria: string;
  preco_custo: number;
  preco_venda: number;
  stock_atual: number;
  stock_minimo: number;
  ativo: boolean;
}

export interface Sale {
  id: string;
  total: number;
  forma_pagamento: PaymentMethod;
  usuario_id: string;
  data: string;
  itens: SaleItem[];
  tipo_documento: DocumentType;
  cliente_nome?: string;
  cliente_nuit?: string;
  cliente_endereco?: string;
}

export interface SaleItem {
  id: string;
  venda_id: string;
  produto_id: string;
  quantidade: number;
  preco_unitario: number;
  nome_produto?: string;
}

export type PaymentMethod = 'dinheiro' | 'multibanco' | 'outro';

export interface CashClosing {
  id: string;
  usuario_id: string;
  data: string;
  total_vendas: number;
  total_dinheiro: number;
  total_multibanco: number;
  observacoes: string;
}

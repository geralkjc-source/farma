
-- SQL Schema para Supabase
-- Execute este script no SQL Editor do seu projeto Supabase

-- 1. Tabela de Utilizadores (Extensão do auth.users)
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  nome TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT DEFAULT 'caixa' CHECK (role IN ('admin', 'caixa')),
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Tabela de Produtos
CREATE TABLE public.produtos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nome TEXT NOT NULL,
  codigo_barras TEXT UNIQUE NOT NULL,
  categoria TEXT,
  preco_custo DECIMAL(10,2) NOT NULL DEFAULT 0,
  preco_venda DECIMAL(10,2) NOT NULL DEFAULT 0,
  stock_atual INTEGER NOT NULL DEFAULT 0,
  stock_minimo INTEGER NOT NULL DEFAULT 0,
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Tabela de Vendas
CREATE TABLE public.vendas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  total DECIMAL(10,2) NOT NULL DEFAULT 0,
  forma_pagamento TEXT CHECK (forma_pagamento IN ('dinheiro', 'multibanco', 'outro')),
  usuario_id UUID REFERENCES public.profiles(id),
  data TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Itens da Venda
CREATE TABLE public.itens_venda (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  venda_id UUID REFERENCES public.vendas(id) ON DELETE CASCADE,
  produto_id UUID REFERENCES public.produtos(id),
  quantidade INTEGER NOT NULL,
  preco_unitario DECIMAL(10,2) NOT NULL
);

-- 5. Movimentações de Stock
CREATE TABLE public.movimentos_stock (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  produto_id UUID REFERENCES public.produtos(id),
  tipo TEXT CHECK (tipo IN ('entrada', 'venda', 'ajuste')),
  quantidade INTEGER NOT NULL,
  usuario_id UUID REFERENCES public.profiles(id),
  data TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. Fecho de Caixa
CREATE TABLE public.fecho_caixa (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  usuario_id UUID REFERENCES public.profiles(id),
  data TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  total_vendas DECIMAL(10,2) NOT NULL,
  total_dinheiro DECIMAL(10,2) NOT NULL,
  total_multibanco DECIMAL(10,2) NOT NULL,
  observacoes TEXT
);

-- RLS (Row Level Security) - Exemplos básicos
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Utilizadores podem ver o seu próprio perfil" ON public.profiles FOR SELECT USING (auth.uid() = id);

ALTER TABLE public.produtos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Qualquer utilizador autenticado pode ver produtos" ON public.produtos FOR SELECT USING (auth.role() = 'authenticated');

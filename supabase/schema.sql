-- =====================================================================
-- Candy Brush (candybrushbrasil.shop) — Schema Supabase
-- Tabelas para Pedidos, Rastreio e Logs de E-mails (Resend)
-- Execute este script no SQL Editor do seu projeto Supabase.
-- =====================================================================

create extension if not exists pgcrypto;

-- 1. Tabela de pedidos
create table if not exists public.pedidos (
  id uuid primary key default gen_random_uuid(),
  external_order_id text unique not null,
  cliente_nome text not null,
  cliente_email text not null,
  cliente_telefone text,
  amount numeric(10, 2) not null default 0,
  status_pagamento text not null default 'Pendente'
    check (status_pagamento in ('Pago', 'Pendente')),
  data_pagamento timestamptz,
  codigo_rastreio text not null,
  codigo_rastreio_real boolean not null default false,
  status_envio text not null default 'Aguardando postagem'
    check (
      status_envio in (
        'Pagamento confirmado',
        'Aguardando postagem',
        'Objeto postado no centro logístico',
        'Em trânsito',
        'Saiu para entrega',
        'Entregue'
      )
    ),
  status_manual boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 2. Tabela de logs de e-mails enviados via Resend
create table if not exists public.email_logs (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references public.pedidos(id) on delete cascade,
  etapa text not null
    check (
      etapa in (
        'confirmacao',
        'postado_1h',
        'em_transito',
        'atualizacao_5d',
        'entregue'
      )
    ),
  email_destino text not null,
  resend_id text,
  status text not null
    check (status in ('enviado', 'erro')),
  erro_detalhe text,
  enviado_em timestamptz not null default now()
);

-- Índices para consultas rápidas em /rastreio e /admin
create index if not exists idx_pedidos_cliente_email on public.pedidos (lower(cliente_email));
create index if not exists idx_pedidos_codigo_rastreio on public.pedidos (upper(codigo_rastreio));
create index if not exists idx_pedidos_status_pagamento on public.pedidos (status_pagamento);
create index if not exists idx_pedidos_data_pagamento on public.pedidos (data_pagamento desc);
create index if not exists idx_email_logs_pedido_id on public.email_logs (pedido_id);
create index if not exists idx_email_logs_pedido_etapa on public.email_logs (pedido_id, etapa, status);
create index if not exists idx_email_logs_resend_id on public.email_logs (resend_id) where resend_id is not null;

-- Trigger para atualizar updated_at automaticamente
create or replace function public.set_pedidos_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_pedidos_updated_at on public.pedidos;
create trigger trg_pedidos_updated_at
before update on public.pedidos
for each row
execute function public.set_pedidos_updated_at();

-- Segurança: ativa RLS (o backend acessa com SUPABASE_SERVICE_ROLE_KEY e o público não consulta direto)
alter table public.pedidos enable row level security;
alter table public.email_logs enable row level security;

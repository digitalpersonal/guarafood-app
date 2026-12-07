-- ==============================================================================
-- 💳 GUARAFOOD - SQL DE MIGRAÇÃO COMPLETA (PAGAMENTOS, GATEWAYS & PERFORMANCE)
-- ==============================================================================
-- Este script garante que todas as colunas JSONB e relacionamentos para gateways
-- de pagamento (Mercado Pago, Asaas, PIX, cartões), histórico de pagamentos
-- fracionados (payment_history/payment_details) e otimizações de performance
-- estejam perfeitamente aplicados no banco PostgreSQL / Supabase.
-- ==============================================================================

-- 1. GARANTIR COLUNAS DE PAGAMENTO E FISCAL NA TABELA ORDERS
do $$ 
begin
    if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'orders' and column_name = 'payment_history') then
        alter table public.orders add column payment_history jsonb default '[]'::jsonb;
    end if;

    if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'orders' and column_name = 'payment_details') then
        alter table public.orders add column payment_details jsonb default '{}'::jsonb;
    end if;

    if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'orders' and column_name = 'fiscal_status') then
        alter table public.orders add column fiscal_status text default 'not_emitted';
    end if;

    if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'orders' and column_name = 'fiscal_nfe') then
        alter table public.orders add column fiscal_nfe jsonb default '{}'::jsonb;
    end if;
end $$;

-- 2. GARANTIR COLUNAS DE CONFIGURAÇÃO DE PAGAMENTO E LOJA NA TABELA RESTAURANTS
do $$ 
begin
    if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'restaurants' and column_name = 'payment_config') then
        alter table public.restaurants add column payment_config jsonb default '{}'::jsonb;
    end if;

    if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'restaurants' and column_name = 'printers') then
        alter table public.restaurants add column printers jsonb default '[]'::jsonb;
    end if;

    if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'restaurants' and column_name = 'staff') then
        alter table public.restaurants add column staff jsonb default '[]'::jsonb;
    end if;
end $$;

-- 3. ÍNDICES DE ALTO DESEMPENHO (ELIMINAÇÃO DO TIMEOUT 57014)
create index if not exists idx_orders_restaurant_id on public.orders(restaurant_id);
create index if not exists idx_orders_timestamp on public.orders(timestamp desc);
create index if not exists idx_orders_restaurant_timestamp on public.orders(restaurant_id, timestamp desc);
create index if not exists idx_restaurants_active on public.restaurants(active);

-- Atualizar estatísticas do otimizador do PostgreSQL
analyze public.orders;
analyze public.restaurants;

-- ==============================================================================
-- FIM DA MIGRAÇÃO COMPLETA DE PAGAMENTOS E PERFORMANCE
-- ==============================================================================

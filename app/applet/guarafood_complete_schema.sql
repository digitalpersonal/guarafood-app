-- ==============================================================================
-- 🚀 GUARAFOOD - DATABASE SCHEMA & COMPLETE MIGRATION SCRIPT
-- ==============================================================================
-- Este script SQL consolida todas as tabelas, colunas, índices de otimização de
-- desempenho (correção do timeout 57014), suporte a equipe (sem PIN, auth por
-- e-mail e senha de 6 dígitos) e configurações por módulo para o GuaraFood.
-- ==============================================================================

-- 1. EXTENSÕES NECESSÁRIAS
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- 2. TABELA DE CATEGORIAS DE RESTAURANTES
create table if not exists public.restaurant_categories (
    id uuid default uuid_generate_v4() primary key,
    name text not null unique,
    icon_url text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. TABELA PRINCIPAL DE RESTAURANTES
create table if not exists public.restaurants (
    id uuid default uuid_generate_v4() primary key,
    name text not null,
    slug text unique,
    active boolean default true not null,
    category text,
    category_id uuid references public.restaurant_categories(id) on delete set null,
    logo text,
    cover_photo text,
    special_info text,
    address text,
    city text,
    phone text,
    delivery_fee numeric(10,2) default 0.00,
    min_order_value numeric(10,2) default 0.00,
    auto_print_orders boolean default true,
    printer_width integer default 80,
    printers jsonb default '[]'::jsonb,
    operating_hours jsonb default '{}'::jsonb,
    preorder_config jsonb default '{}'::jsonb,
    payment_config jsonb default '{}'::jsonb,
    loyalty_program jsonb default '{}'::jsonb,
    staff jsonb default '[]'::jsonb, -- Armazena equipe: {id, name, email, password, role, canAccessFinancial, active} (sem PIN)
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. TABELA DE PEDIDOS (COM ÍNDICES DE ALTO DESEMPENHO CONTRA TIMEOUT 57014)
create table if not exists public.orders (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    customer_name text,
    customer_phone text,
    delivery_address text,
    items jsonb default '[]'::jsonb not null,
    total numeric(10,2) not null,
    subtotal numeric(10,2) default 0.00,
    delivery_fee numeric(10,2) default 0.00,
    discount numeric(10,2) default 0.00,
    status text default 'Novo Pedido' not null,
    payment_status text default 'pending',
    payment_method text,
    change_for numeric(10,2),
    table_number text,
    comanda_number text,
    is_preorder boolean default false,
    preorder_date text,
    fiscal_status text default 'not_emitted',
    fiscal_nfe jsonb default '{}'::jsonb,
    timestamp timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Índices essenciais para consultas rápidas de pedidos e prevenção de statement timeout (57014)
create index if not exists idx_orders_restaurant_id on public.orders(restaurant_id);
create index if not exists idx_orders_timestamp on public.orders(timestamp desc);
create index if not exists idx_orders_restaurant_timestamp on public.orders(restaurant_id, timestamp desc);
create index if not exists idx_restaurants_active on public.restaurants(active);

-- 5. TABELAS AUXILIARES DE SUPORTE AO CARDÁPIO E OPERAÇÃO
create table if not exists public.menu_categories (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    name text not null,
    icon_url text,
    display_order integer default 0,
    available_start_time text,
    available_end_time text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.menu_items (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    name text not null,
    description text,
    price numeric(10,2) not null,
    category text not null,
    image text,
    available boolean default true,
    display_order integer default 0,
    options jsonb default '[]'::jsonb,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.addons (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    name text not null,
    price numeric(10,2) default 0.00,
    category text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.combos (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    title text not null,
    description text,
    price numeric(10,2) not null,
    items jsonb default '[]'::jsonb,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.promotions (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    title text not null,
    description text,
    price numeric(10,2) not null,
    start_date text,
    end_date text,
    days_of_week jsonb default '[]'::jsonb,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.coupons (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    code text not null,
    discount_type text default 'percentage',
    discount_value numeric(10,2) not null,
    min_spend numeric(10,2) default 0.00,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.expenses (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    description text not null,
    amount numeric(10,2) not null,
    date text not null,
    category text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.featured_promos (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    title text not null,
    description text,
    price numeric(10,2) not null,
    original_price numeric(10,2),
    image text,
    active boolean default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.comandas_ativas (
    id uuid default uuid_generate_v4() primary key,
    restaurant_id uuid references public.restaurants(id) on delete cascade not null,
    comanda_number text not null,
    customer_name text,
    items jsonb default '[]'::jsonb,
    total numeric(10,2) default 0.00,
    status text default 'open',
    opened_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ==============================================================================
-- FIM DO SCRIPT DE SCHEMA E MIGRAÇÃO COMPLETA DO GUARAFOOD
-- ==============================================================================

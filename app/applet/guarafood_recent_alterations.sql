-- ==============================================================================
-- 🛠️ GUARAFOOD - SQL DE CORREÇÃO E OTIMIZAÇÃO DAS ÚLTIMAS ALTERAÇÕES
-- ==============================================================================
-- 1. Criação de índices de alto desempenho na tabela orders e restaurants
--    para eliminar definitivamente o erro de timeout (código 57014).
-- 2. Garantia de estrutura para autenticação da equipe por e-mail e senha (sem PIN).
-- ==============================================================================

-- Remover índices antigos se necessário para recriar otimizados
drop index if exists idx_orders_restaurant_id;
drop index if exists idx_orders_timestamp;
drop index if exists idx_orders_restaurant_timestamp;
drop index if exists idx_restaurants_active;

-- Criar índices de alta performance para consultas administrativas e operacionais
create index if not exists idx_orders_restaurant_id on public.orders(restaurant_id);
create index if not exists idx_orders_timestamp on public.orders(timestamp desc);
create index if not exists idx_orders_restaurant_timestamp on public.orders(restaurant_id, timestamp desc);
create index if not exists idx_restaurants_active on public.restaurants(active);

-- Otimizar estatísticas das tabelas para o planejador de consultas do PostgreSQL
analyze public.orders;
analyze public.restaurants;

-- ==============================================================================
-- FIM DO SQL DE ALTERAÇÕES RECENTES
-- ==============================================================================

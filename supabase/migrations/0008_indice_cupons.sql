-- Lista de ofertas com cupom (/cupons e vitrine da página inicial). Poucas ofertas têm cupom, e sem
-- este índice o banco lê todas as ofertas da loja para achá-las, o que já passou do tempo limite.
create index if not exists offers_coupon_idx on public.offers (source, id) where active and coupon_code is not null;

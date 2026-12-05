-- Amazon sem API: a oferta é publicada sem preço ("Ver preço na Amazon").
alter table public.offers alter column price drop not null;

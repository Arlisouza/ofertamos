# Ofertamos

Site de ofertas com links de afiliado: reúne promoções da Shopee, AliExpress, lojas da Awin,
Mercado Livre, Magalu e Amazon em um só lugar.

Feito com Next.js 16 + Supabase (Postgres). Hospedagem recomendada: Vercel.

## Como as ofertas entram no site

| Loja | Como entra | Frequência |
|---|---|---|
| Shopee | Automático, Open API de afiliados | De hora em hora |
| AliExpress | Automático, Affiliate API | De hora em hora |
| Lojas da Awin | Automático, feeds de produtos | De hora em hora (a loja costuma atualizar o feed 1x por dia) |
| Mercado Livre | Manual, pelo painel `/admin` | Quando você cadastrar |
| Magalu | Manual, pelo painel `/admin` | Quando você cadastrar |
| Amazon | Manual pelo painel; automático depois de 10 vendas em 30 dias (Creators API, a implementar) | |

Ofertas automáticas que somem da loja por 48 horas são pausadas sozinhas. Ofertas manuais só
saem do ar quando você pausa no painel.

Todo clique em "Ver oferta" passa por `/ir/<id>`, que conta o clique e redireciona para o link
de afiliado.

## Colocar no ar (passo a passo)

1. **Supabase**: crie um projeto grátis em supabase.com. No SQL Editor, cole e rode
   `supabase/migrations/0001_ofertas.sql`. Em Project Settings > API, copie a URL, a
   `anon key` e a `service_role key`.
2. **Vercel**: em vercel.com, "Add New Project" e importe este repositório. Em Environment
   Variables, cadastre as variáveis de `.env.example`. Faça o deploy.
3. **Domínio**: na Vercel, em Settings > Domains, adicione `ofertamos.com.br` e siga as
   instruções de DNS no seu registrador.
4. **Sincronização automática**: neste repositório do GitHub, em Settings > Secrets and
   variables > Actions, crie `SITE_URL` (ex.: `https://ofertamos.com.br`) e `CRON_SECRET`
   (o mesmo valor cadastrado na Vercel). O workflow `.github/workflows/sync.yml` chama o site
   de hora em hora.
5. **Credenciais das lojas**: à medida que os cadastros de afiliado forem aprovados, preencha
   as variáveis da Shopee, AliExpress e Awin na Vercel e faça um novo deploy.

Sem o Supabase configurado, o site roda em **modo demonstração**, com ofertas de exemplo e
um aviso no topo.

## Painel

`/admin`, protegido pela senha `ADMIN_PASSWORD` (o usuário pode ser qualquer um).
Cole o link de afiliado, clique em "Preencher" para puxar título, foto e preço da página, confira
e publique.

## O que buscar em cada loja

Edite `src/lib/sources/config.ts`: palavras-chave, quantidade por busca e desconto mínimo.

## Desenvolvimento

```bash
npm install
cp .env.example .env.local   # preencha o que tiver
npm run dev                  # http://localhost:3000
```

Rodar a sincronização à mão:

```bash
curl -X POST http://localhost:3000/api/sync -H "Authorization: Bearer $CRON_SECRET"
```

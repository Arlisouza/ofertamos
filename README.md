# Ofertamos

Site de ofertas com links de afiliado: reúne promoções da Shopee, AliExpress, lojas da Awin,
Mercado Livre, Magalu e Amazon em um só lugar.

Feito com Next.js 16 + Supabase (Postgres). Hospedagem: Google Cloud Run.

## Como as ofertas entram no site

| Loja | Como entra | Frequência |
|---|---|---|
| Shopee | Automático, Open API de afiliados | De hora em hora |
| AliExpress | Automático, Affiliate API | De hora em hora |
| Lojas da Awin | Automático, feeds de produtos | De hora em hora (a loja costuma atualizar o feed 1x por dia) |
| Mercado Livre | Manual, pelo painel `/admin` | Quando você cadastrar |
| Magalu | Pela loja oficial dela na Shopee (API da Shopee). Pelo programa da própria Magalu, só manual, no painel `/admin` | De hora em hora |
| Shein, Temu e TikTok Shop | Manual, pelo painel `/admin` | Quando você cadastrar |
| Amazon | Manual pelo painel; automático depois de 10 vendas em 30 dias (Creators API, a implementar) | |

Ofertas automáticas que somem da loja por 48 horas são pausadas sozinhas. Ofertas manuais só
saem do ar quando você pausa no painel. Oferta pausada no painel continua pausada: a sincronização
não a coloca de volta no ar.

Shein, Temu, TikTok Shop, Magalu e Mercado Livre não têm API ligada ao site: o preço delas é conferido à mão, em "Conferir
preços à mão" no `/admin`. Depois de 7 dias sem conferência, o anúncio fica no ar sem o preço. O link de
afiliado do TikTok Shop vale até 100 dias: aos 90, a mesma lista pede para trocar.

**Listas sem fim:** a página inicial, as categorias e a busca misturam as ofertas de todas as lojas e
carregam mais conforme a pessoa rola a tela (`/api/ofertas`). A busca junta as ofertas do banco com o
catálogo inteiro da Shopee e do AliExpress, ao vivo pelas APIs oficiais (em cache por algumas horas).
Não há filtro nem página por loja.

Cada anúncio mostra a loja em texto pequeno ("Vendido na Shopee"), sem logotipo: Mercado Livre e Temu
exigem destino claro, e Shopee, Magalu e Shein não permitem usar o logotipo. O botão leva direto ao
link de afiliado; o clique é contado em segundo plano (`/api/clique/<id>`). O endereço `/ir/<id>`
também conta e redireciona, para usar em Telegram e WhatsApp.

**Stories:** a linha abaixo dos banners mostra produtos com vídeo (coluna `video_url`). Hoje só a API do
AliExpress traz vídeo; a da Shopee não informa. O vídeo toca direto do endereço que a loja fornece e só é
baixado quando a pessoa abre o story. Com menos de 4 produtos com vídeo, a linha não aparece.

## Colocar no ar no Google Cloud (passo a passo)

O site roda no **Cloud Run** (região São Paulo, `southamerica-east1`). A cada push na branch
`main`, o **Cloud Build** gera uma nova versão e publica sozinho (`cloudbuild.yaml`).

1. **Supabase**: crie um projeto grátis em supabase.com. No SQL Editor, cole e rode
   os arquivos de `supabase/migrations/`, em ordem. Em Project Settings > API, copie a URL, a
   `anon key` e a `service_role key`.
2. **Google Cloud**: no projeto, ative as APIs Cloud Run, Cloud Build e Artifact Registry.
   Crie um repositório no Artifact Registry chamado `ofertamos` (formato Docker, região
   `southamerica-east1`).
3. **Gatilho de deploy**: em Cloud Build > Gatilhos, conecte este repositório do GitHub e crie
   um gatilho para push na branch `main`, usando o arquivo `cloudbuild.yaml`. Em variáveis de
   substituição, preencha `_SUPABASE_URL` e `_SUPABASE_ANON_KEY` (opcionais: `_CONTACT_EMAIL`, `_TELEGRAM_URL`, `_WHATSAPP_URL`, `_INSTAGRAM_URL`, que ligam os botões de comunidade). A conta de serviço do Cloud
   Build precisa dos papéis "Cloud Run Admin" e "Service Account User".
4. **Primeiro deploy**: rode o gatilho uma vez. Depois, em Cloud Run > ofertamos > Editar e
   implantar nova revisão > Variáveis, cadastre as variáveis secretas de `.env.example`
   (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PASSWORD`,
   `CRON_SECRET` e as das lojas). Elas ficam guardadas nos próximos deploys.
5. **Domínio**: `ofertamos.com.br` aponta para o Firebase Hosting, que repassa as visitas ao Cloud Run
   (`firebase.json`). O DNS fica no registro.br.
6. **Sincronização automática**: neste repositório do GitHub, em Settings > Secrets and
   variables > Actions, crie `CRON_SECRET` (o mesmo valor do Cloud Run). O workflow
   `.github/workflows/sync.yml` chama o Cloud Run direto. O GitHub pula boa parte dos horários marcados,
   então cada execução fica umas 5 horas no ar, sincronizando de hora em hora, e a seguinte continua. A
   execução fica vermelha quando uma loja falha em todas as partes.

O site também roda na Vercel sem mudanças, se preferir.

Sem o Supabase configurado, o site roda em **modo demonstração**, com ofertas de exemplo e
um aviso no topo.

## Painel

`/admin`, protegido pela senha `ADMIN_PASSWORD` (o usuário pode ser qualquer um).
Cole o link de afiliado e preencha título, preço e foto à mão. O site não lê as páginas das lojas
automaticamente, porque os programas de afiliados proíbem raspagem.

Todo anúncio precisa ter foto: sem ela a oferta não aparece no site. Como a Amazon só permite foto pela
Creators API, ofertas da Amazon ficam de fora até essa API ser liberada.

## Posts do Instagram

`/admin/instagram` é a fila de posts do @ofertamos: o site escolhe as ofertas, monta a arte e a legenda, e
**nada é publicado sem aprovação**. Por dia são um reel com voz (12h30), um post (19h) e dois
stories (12h e 17h). O modelo do post muda conforme o dia da semana (`src/lib/instagram/prepare.ts`).

- **Frases:** `src/lib/instagram/ideas.ts` tem as ideias escritas à mão. Só entram ofertas da Shopee que
  combinam com uma ideia, com foto sem texto do vendedor. Para variar mais, acrescente ideias ali.
- **Artes:** `src/lib/instagram/art.tsx`, em JPEG, servidas em `/api/instagram/arte/:id/:pagina`.
- **Reel com voz (todo dia):** o site escreve o roteiro com as falas de `ideas.ts`, e o workflow "Gerar reels"
  (pasta `reels/`) grava a locutora, confere por transcrição se os preços foram ditos certos e monta o vídeo. Ele
  aparece no painel para aprovação. A sincronização chama esse workflow a cada volta (cerca de uma hora); para
  adiantar, use "Run workflow" no GitHub. Os vídeos
  ficam no Supabase Storage. A voz é a Achernar, do Google Cloud Text-to-Speech, gravada por `voice.ts`.
- **Preço:** é conferido de novo na hora de publicar. Se mudou ou a oferta saiu do ar, o post volta para aprovação.
- **Link do perfil:** `/instagram` mostra os produtos dos posts publicados. Os cliques dali aparecem no painel.
- **Aviso:** link de afiliado é publicidade (Conar), por isso a legenda precisa começar com "Publicidade".

Para ligar:

1. Rode `supabase/migrations/0009_instagram.sql` e `0010_reels.sql` no SQL Editor do Supabase.
2. No app da Meta (developers.facebook.com), que precisa pertencer a um portfólio empresarial, abra a API do
   Instagram, "Configuração da API com login unificado", crie uma configuração com `instagram_basic` e
   `instagram_content_publish` e cadastre a URL `https://ofertamos.com.br/admin/instagram/callback`. Coloque
   `INSTAGRAM_APP_ID`, `INSTAGRAM_CONFIG_ID` e `INSTAGRAM_APP_SECRET` no Cloud Run. O perfil precisa ser profissional
   e estar no mesmo portfólio.
3. No painel, toque em "Conectar o @ofertamos". O prazo do acesso é o escolhido na configuração; o painel avisa se vencer.
4. No Google Cloud Scheduler, crie uma tarefa a cada 10 minutos (`*/10 * * * *`) com POST para
   `/api/instagram/rotina` no endereço `run.app` do Cloud Run, token OIDC da conta de serviço e público-alvo iguais a
   `_CRON_SERVICE_ACCOUNT` e `_CRON_AUDIENCE` do `cloudbuild.yaml`, e prazo de 5 minutos. O agendamento do GitHub atrasa horas, por isso não serve aqui.

## Banners e destaques

Os banners da página inicial escolhem sozinhos as melhores ofertas do banco, com as lojas intercaladas
(`src/lib/banners.ts`). Oferta marcada como destaque no painel tem preferência.

O cartão muda de cor (`src/lib/highlight.ts`): **roxo** quando o cupom do produto vence em até
5 dias; **preto com foguinho** para 70% de desconto ou mais e economia de pelo menos R$ 30; **vermelho**
para 60% ou mais; **amarelo** para economia de R$ 50 ou mais. Os demais ficam brancos.

## O que buscar em cada loja

Edite `src/lib/sources/config.ts`: palavras-chave, quantas páginas do catálogo ler e desconto mínimo.

## Desenvolvimento

```bash
npm install
cp .env.example .env.local   # preencha o que tiver
npm run dev                  # http://localhost:3000
```

Rodar a sincronização à mão:

```bash
curl -X POST "http://localhost:3000/api/sync?source=shopee&parte=1&partes=2" -H "Authorization: Bearer $CRON_SECRET"
```

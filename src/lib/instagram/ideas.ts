/**
 * Ideias de post escritas à mão. O título dos anúncios vem cheio de palavras-chave, então a frase da
 * arte e a abertura da legenda saem daqui, e só entram ofertas que combinam com uma ideia.
 *
 * Cuidado ao criar uma ideia: a frase precisa ser verdade para qualquer produto que `match` aceite.
 */
export interface Idea {
  theme: ThemeId;
  /** Busca no banco (websearch do Postgres, em português). */
  search: string;
  /** Precisa bater com o título sem acentos e em minúsculas. */
  match: RegExp;
  /** Título com isto é acessório, peça de reposição ou outro produto. */
  skip?: RegExp;
  /** Frase da arte: até 3 linhas de uns 14 caracteres. */
  headline: string;
  /** Abertura da legenda: a situação de quem compra. */
  hook: string;
  /** Um pedido só, no fim da legenda. */
  ask: string;
}

export type ThemeId = "cozinha" | "carro" | "casa" | "ferramentas" | "mesa" | "cuidado" | "pets";

/** `cover` é a capa do carrossel; a linha "até R$ X" entra embaixo. */
export const THEMES: Record<ThemeId, { cover: string; hook: string; tag: string }> = {
  cozinha: { cover: "Cozinha\nem ordem", hook: "Pia cheia, gaveta travada, tampa sem lugar.", tag: "cozinhaorganizada" },
  carro: { cover: "Achados\npro carro", hook: "Farelo no banco, celular solto, porta-malas bagunçado.", tag: "carro" },
  casa: { cover: "Casa\narrumada", hook: "Aquele canto da casa que ninguém mais quer olhar.", tag: "casaorganizada" },
  ferramentas: { cover: "Conserto\nem casa", hook: "O parafuso soltou e a ferramenta certa nunca está por perto.", tag: "ferramentas" },
  mesa: { cover: "Mesa de\ntrabalho", hook: "Fio enrolado, tela baixa e nenhum espaço para o café.", tag: "homeoffice" },
  cuidado: { cover: "Cuidado\nem casa", hook: "Para cuidar de você sem sair de casa.", tag: "autocuidado" },
  pets: { cover: "Achados\npro pet", hook: "Para quem divide o sofá com um cachorro ou um gato.", tag: "pets" },
};

/** Vale para todas as ideias: kits de peças, atacado e réplicas não rendem um bom post. */
export const SKIP_ALWAYS = /\b(refil|reposicao|peca de|pecas de reposicao|adesivo para|capa para|compativel com|atacado|revenda|replica|usado|seminovo|sucata)\b/;

export const IDEAS: Idea[] = [
  // Cozinha
  { theme: "cozinha", search: "escorredor louça", match: /^(\w+ ){0,2}escorredor.*\blouca/, headline: "Louça seca\nsem ocupar\na pia toda", hook: "A louça lavada tomou conta da pia de novo?", ask: "Sua pia tem espaço para um desses?" },
  { theme: "cozinha", search: "porta temperos", match: /^(\w+ ){0,2}porta[- ]temperos?\b/, headline: "Tempero\nà vista,\nna hora certa", hook: "O orégano sumiu no fundo do armário outra vez.", ask: "Qual tempero não pode faltar aí?" },
  { theme: "cozinha", search: "pote hermético", match: /^(\w+ ){0,3}potes?\b.*hermetic/, headline: "Mantimento\nfechado\nde verdade", hook: "Pacote preso com pregador não segura a crocância de nada.", ask: "O que você guardaria primeiro?" },
  { theme: "cozinha", search: "triturador manual alho", match: /^(mini )?(processador|triturador|picador)\b.*manual/, skip: /eletric|usb|recarreg/, headline: "Alho picado\nsem usar\ntomada", hook: "Alho picado sem ficar com o cheiro na mão até amanhã.", ask: "Você pica na faca ou já aposentou?" },
  { theme: "cozinha", search: "descanso colher panela", match: /^(\w+ ){0,2}(descanso|suporte|apoio)\b.*\b(colher|utensilios|tampa)/, headline: "Colher suja\nfora do fogão", hook: "Mexeu a panela e a colher foi parar em cima do fogão.", ask: "Onde você apoia a sua hoje?" },
  { theme: "cozinha", search: "dispenser detergente", match: /^(\w+ ){0,2}(dispenser|porta detergente|dosador)\b.*(detergente|esponja)/, headline: "Detergente\ne esponja\nno lugar", hook: "Frasco escorregando e esponja molhada na beira da pia.", ask: "Sua pia pede um desses?" },
  { theme: "cozinha", search: "balança digital cozinha", match: /^(mini )?balanca\b.*cozinha/, headline: "Receita\nna medida", hook: "Uma xícara de farinha nunca pesa a mesma coisa duas vezes.", ask: "Você pesa ou vai no olho?" },
  { theme: "cozinha", search: "organizador geladeira", match: /^(\w+ ){0,2}organizador(es)?\b.*geladeira/, headline: "Geladeira\nque dá para\nenxergar", hook: "O iogurte venceu porque estava escondido atrás do pote.", ask: "Como está a sua geladeira agora?" },
  { theme: "cozinha", search: "garrafa térmica", match: /^garrafa termica\b/, headline: "Café quente\nlonge da\ncozinha", hook: "O café esfriou antes da segunda reunião?", ask: "Café ou água gelada na sua?" },
  { theme: "cozinha", search: "forma silicone air fryer", match: /^(\w+ ){0,3}forma\b.*silicone.*(air ?fryer|fritadeira)/, headline: "Air fryer\nmais fácil\nde lavar", hook: "A melhor parte da air fryer acaba na hora de lavar o cesto.", ask: "O que você mais faz na air fryer?" },
  // Carro
  { theme: "carro", search: "aspirador portátil carro", match: /^(mini )?aspirador\b.*(carro|automotivo|veicular)/, headline: "Farelo fora\ndo banco", hook: "O lanche no carro acabou, mas o farelo ficou.", ask: "Quem é que come no seu carro?" },
  { theme: "carro", search: "suporte celular veicular", match: /^suporte\b.*(celular|telefone).*(carro|veicular|painel)/, headline: "Mapa à vista,\nmão livre", hook: "Celular no colo não é lugar de mapa.", ask: "Onde o seu celular vai hoje?" },
  { theme: "carro", search: "compressor ar portátil", match: /^(mini )?compressor\b.*\b(portatil|digital)/, headline: "Pneu cheio\nem qualquer\nlugar", hook: "Pneu murcho em dia de pressa, e o posto lá longe.", ask: "Você calibra toda semana ou esquece?" },
  { theme: "carro", search: "organizador porta malas", match: /^(\w+ ){0,2}(organizador|bolsa organizadora|caixa organizadora)\b.*porta[- ]malas/, headline: "Compras\nparadas no\nporta-malas", hook: "Fez a curva e as compras foram passear.", ask: "O que vive rolando no seu porta-malas?" },
  { theme: "carro", search: "carregador veicular", match: /^carregador\b.*(veicular|carro)/, headline: "Bateria cheia\nno caminho", hook: "Saiu de casa com 12% de bateria outra vez.", ask: "Você sai de casa com quantos por cento?" },
  // Casa
  { theme: "casa", search: "luminária magnética recarregável", match: /^(\w+ ){0,2}(luminaria|lampada|luz)\b.*recarregavel/, skip: /projetor|galaxia|decorativ/, headline: "Luz onde\nfaltava\ntomada", hook: "Armário escuro e nenhuma tomada por perto?", ask: "Onde você colocaria a sua?" },
  { theme: "casa", search: "organizador gaveta", match: /^(\w+ ){0,2}(organizador(es)?|colmeia)\b.*gavetas?/, skip: /mesa|torre|gaveteiro|\d gavetas/, headline: "Gaveta que\nabre e mostra\ntudo", hook: "Toda casa tem a gaveta que ninguém tem coragem de abrir.", ask: "Qual gaveta sua precisa disso?" },
  { theme: "casa", search: "sapateira", match: /^sapateira\b/, headline: "Sapato fora\ndo caminho", hook: "Quem nunca tropeçou no próprio tênis na entrada de casa?", ask: "Quantos pares ficam na sua porta?" },
  { theme: "casa", search: "mop giratório", match: /^(\w+ ){0,1}mop\b/, headline: "Chão limpo\nsem torcer\npano", hook: "Torcer pano de chão é a parte que ninguém sente falta.", ask: "Mop ou rodo e pano?" },
  { theme: "casa", search: "umidificador ar", match: /^(kit )?(mini )?umidificador\b/, headline: "Ar seco?\nLiga e deixa\ntrabalhar", hook: "Tempo seco, ar-condicionado ligado e garganta reclamando.", ask: "Quarto ou escritório?" },
  { theme: "casa", search: "varal", match: /^(mini )?varal\b/, headline: "Roupa seca\nem pouco\nespaço", hook: "Apartamento pequeno e roupa pendurada na cadeira.", ask: "Onde a sua roupa seca hoje?" },
  { theme: "casa", search: "cabides", match: /^(kit )?(\d+ )?cabides?\b/, headline: "Mais roupa\nno mesmo\narmário", hook: "O armário está cheio ou só mal aproveitado?", ask: "Seu armário fecha sem empurrar?" },
  { theme: "casa", search: "fita led", match: /^(\w+ ){0,1}fita\b.*\bled\b/, headline: "O quarto\nganha outra\nluz", hook: "Trocar a luz muda o quarto mais do que trocar o móvel.", ask: "Qual cor você deixaria acesa?" },
  { theme: "casa", search: "lençol casal", match: /^(jogo de cama|jogo de lencol|kit lencol|lencol)\b/, headline: "Cama nova\nsem trocar\no colchão", hook: "Deitar em lençol limpo é o melhor momento da semana.", ask: "Cor lisa ou estampa?" },
  // Ferramentas
  { theme: "ferramentas", search: "parafusadeira", match: /^(kit )?(mini )?(parafusadeira|furadeira)\b/, skip: /precisao|celular/, headline: "Móvel montado\nantes do\njantar", hook: "O móvel chegou desmontado e a chave de fenda já cansou a mão.", ask: "Você monta ou chama alguém?" },
  { theme: "ferramentas", search: "kit ferramentas", match: /^(kit|jogo|maleta)\b.*\b(ferramentas?|chaves?)\b/, skip: /brinquedo|infantil|cozinha|jardin/, headline: "A chave certa\nnum kit só", hook: "O parafuso é pequeno, mas a procura pela chave demora meia hora.", ask: "Quem conserta as coisas na sua casa?" },
  { theme: "ferramentas", search: "trena", match: /^(mini )?trena\b/, headline: "Meça antes\nde comprar", hook: "O sofá não passou na porta. Faltou medir.", ask: "Já comprou algo que não coube?" },
  { theme: "ferramentas", search: "lanterna recarregável", match: /^(mini )?lanterna\b.*(recarregavel|usb)/, headline: "Faltou luz?\nTenha uma\npor perto", hook: "Faltou luz e a lanterna do celular está com 5%.", ask: "Falta muita luz por aí?" },
  // Mesa de trabalho
  { theme: "mesa", search: "suporte notebook", match: /^(\w+ ){0,1}suporte\b.*notebook/, headline: "Tela mais\nalta na mesa", hook: "O pescoço reclama no fim do dia e a culpa é da altura da tela.", ask: "Sua tela está na altura certa?" },
  { theme: "mesa", search: "mouse sem fio", match: /^mouse\b.*(sem fio|wireless|bluetooth)/, skip: /mouse ?pad/, headline: "Um fio\na menos\nna mesa", hook: "Fio do mouse enroscado na xícara de café.", ask: "Com fio ou sem fio?" },
  { theme: "mesa", search: "mouse pad grande", match: /^(\w+ ){0,1}mouse ?pad\b/, headline: "Mesa inteira\npara o\nmouse correr", hook: "O mouse sempre acaba antes da mesa.", ask: "Mesa limpa ou cheia de coisa?" },
  { theme: "mesa", search: "organizador cabos", match: /^(\w+ ){0,2}(organizador|prendedor|abracadeira)\b.*\b(cabos?|fios?)\b/, headline: "Fio enrolado?\nResolvido", hook: "Olhe atrás da sua mesa agora. É isso.", ask: "Teve coragem de olhar?" },
  { theme: "mesa", search: "fone ouvido bluetooth", match: /^(fones?|headset|headphone)\b.*(bluetooth|sem fio)/, skip: /iphone|airpods|samsung|xiaomi|jbl|apple/, headline: "Música sem\nfio nenhum", hook: "Desembaraçar fone virou coisa do passado.", ask: "O que está tocando aí?" },
  { theme: "mesa", search: "teclado sem fio", match: /^(kit )?teclado\b.*(sem fio|bluetooth|wireless)/, headline: "Escreva\nsem fio\nna mesa", hook: "O teclado do notebook o dia inteiro cansa.", ask: "Teclado silencioso ou barulhento?" },
  // Cuidado
  { theme: "cuidado", search: "massageador", match: /^(mini )?(massageador|pistola massageadora|pistola de massagem)\b/, skip: /facial|pele|rosto|olhos|papada|couro cabeludo|\bpes\b|intimo|sexual|vibrador|adulto|erotic/, headline: "Para as costas\nno fim\ndo dia", hook: "O dia acabou e as costas ainda estão no trabalho.", ask: "Onde a tensão pega mais em você?" },
  { theme: "cuidado", search: "escova secadora", match: /^escova\b.*(secadora|alisadora|modeladora)/, headline: "Seca e\nmodela de\numa vez", hook: "Secador numa mão, escova na outra e o braço pedindo socorro.", ask: "Quanto tempo você leva para secar?" },
  { theme: "cuidado", search: "aparador pelos", match: /^(kit )?(maquina|aparador|barbeador)\b.*(pelos|barba|cabelo|aparador)/, skip: /cachorro|pet|gato|animais|feminin|mulher|nariz|corporal|depila/, headline: "Barba feita\nem casa", hook: "A barba cresceu e a agenda do barbeiro está cheia.", ask: "Barbeiro ou em casa?" },
  { theme: "cuidado", search: "necessaire organizadora", match: /^(kit )?(\d+ )?necessaires?\b/, headline: "Cada coisa\nno seu canto\nda mala", hook: "Abrir a mala e achar o shampoo na roupa.", ask: "Qual é a próxima viagem?" },
  { theme: "cuidado", search: "espelho led maquiagem", match: /^espelho\b.*(led|luz)/, headline: "Luz certa\nno rosto", hook: "A luz do banheiro engana, e você só descobre na rua.", ask: "Onde você se arruma?" },
  // Pets
  { theme: "pets", search: "escova pelos pet", match: /^(\w+ ){0,2}(escova|rasqueadeira|luva|pente)\b.*(pet|cachorro|cao|gato|caes)/, headline: "Menos pelo\nno sofá", hook: "Roupa preta e gato branco: a combinação de sempre.", ask: "Mostra nos comentários: cachorro ou gato?" },
  { theme: "pets", search: "cama pet", match: /^(\w+ ){0,1}(cama|caminha)\b.*(pet|cachorro|gato|cao)/, headline: "Uma cama\nque é só dele", hook: "Ele dorme na sua cama porque ainda não tem a dele.", ask: "Será que ele usaria?" },
  { theme: "pets", search: "fonte água gato", match: /^(\w+ ){0,2}(fonte|bebedouro)\b.*(gato|pet|cachorro)/, headline: "Água sempre\nem movimento", hook: "O pote está cheio, mas ele prefere a torneira.", ask: "O seu também pede água na torneira?" },
  { theme: "pets", search: "comedouro pet", match: /^(\w+ ){0,2}comedouro\b/, skip: /^tapete/, headline: "Comida no\npote, não\nno chão", hook: "Hora da ração e metade vai para o chão.", ask: "Quem come mais rápido na sua casa?" },
  { theme: "pets", search: "brinquedo cachorro", match: /^(kit )?(\w+ )?brinquedos?\b.*(cachorro|pet|gato|caes)/, headline: "Troque o\nchinelo por\nisto", hook: "Mais um chinelo perdido para o tédio.", ask: "O que o seu já destruiu?" },
];

/** Título sem acentos e em minúsculas, como `match` e `skip` esperam. */
export function plain(title: string): string {
  return title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/^[^a-z0-9]+/, "");
}

export function fits(idea: Idea, title: string): boolean {
  const t = plain(title);
  return idea.match.test(t) && !SKIP_ALWAYS.test(t) && !idea.skip?.test(t);
}

/** Dicas de quarta-feira: conteúdo próprio, sem oferta e sem link de afiliado. */
export interface Tip {
  /** Primeira linha da arte, em vermelho; a segunda sai em preto. */
  title: [string, string];
  steps: [string, string][];
  caption: string;
}

export const TIPS: Tip[] = [
  {
    title: ["“90% off”", "de qual preço?"],
    steps: [
      ["Busque o mesmo produto", "em outras lojas. O preço normal aparece rápido."],
      ["Olhe o preço final com frete,", "não a porcentagem."],
      ["Leia as avaliações com foto", "antes de se animar com o desconto."],
    ],
    caption: "“90% off” só vale se o preço de antes era real. Antes de comprar, busque o mesmo produto em outras lojas, some o frete e leia as avaliações com foto.\n\nSalve este post para a próxima compra.\n\n#dicasdecompra #economizar",
  },
  {
    title: ["Vai caber?", "Meça antes"],
    steps: [
      ["Ache as medidas no anúncio.", "Foto engana, centímetro não."],
      ["Marque no lugar com fita", "a largura e a profundidade."],
      ["Confira o caminho:", "porta, corredor e elevador."],
    ],
    caption: "Antes de comprar qualquer coisa para a casa, procure as medidas no anúncio e marque o espaço com fita adesiva. Dois minutos que evitam uma devolução.\n\nSalve para quando for comprar o próximo móvel.\n\n#dicasdecompra #casa",
  },
  {
    title: ["Se arrependeu?", "Você tem 7 dias"],
    steps: [
      ["Vale para compra pela internet.", "O prazo conta a partir da entrega."],
      ["Peça pelo aplicativo da loja,", "para o pedido ficar registrado."],
      ["O valor volta inteiro,", "inclusive o frete que você pagou."],
    ],
    caption: "Comprou pela internet e se arrependeu? O Código de Defesa do Consumidor (artigo 49) dá 7 dias, a partir da entrega, para desistir e receber de volta o que pagou. Faça o pedido pelo aplicativo da loja, para ficar registrado.\n\nEnvie para quem precisa saber disso.\n\n#direitodoconsumidor #dicasdecompra",
  },
  {
    title: ["127 ou 220?", "Olhe antes"],
    steps: [
      ["Descubra a voltagem da sua casa.", "Na dúvida, veja um aparelho que já funciona aí."],
      ["Confira a opção escolhida", "no carrinho, não só na foto."],
      ["Bivolt funciona nas duas,", "mas alguns têm uma chave para virar antes."],
    ],
    caption: "Ligar um aparelho 127 V em tomada 220 V pode queimar o aparelho na hora. Antes de fechar o pedido, confira a voltagem da opção que está no carrinho.\n\nSalve para a próxima compra.\n\n#dicasdecompra #casa",
  },
  {
    title: ["Loja boa?", "3 olhadas"],
    steps: [
      ["Leia as avaliações ruins primeiro.", "Elas contam o que a foto não mostra."],
      ["Procure fotos de quem comprou.", "É assim que o produto chega."],
      ["Veja se a loja responde", "as perguntas de outros clientes."],
    ],
    caption: "Antes de comprar de uma loja que você não conhece: leia as avaliações ruins, procure fotos de quem já comprou e veja se ela responde às perguntas.\n\nO que você olha primeiro?\n\n#dicasdecompra #compraonline",
  },
  {
    title: ["De onde sai", "o seu pedido?"],
    steps: [
      ["Veja a origem no anúncio.", "Ela muda o prazo e o imposto."],
      ["Coloque o seu CEP", "e olhe a data antes de pagar."],
      ["É presente? Conte uma folga.", "O prazo informado é uma previsão."],
    ],
    caption: "Produto que já está no Brasil não passa pela alfândega na sua compra. Confira a origem e o prazo para o seu CEP antes de pagar.\n\nSalve para a próxima compra.\n\n#dicasdecompra #compraonline",
  },
];

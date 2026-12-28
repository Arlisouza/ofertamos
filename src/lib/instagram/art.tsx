import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { CSSProperties, ReactNode } from "react";
import sharp from "sharp";
import { COUPONS_CHECKED_AT } from "@/lib/cupons";
import { formatDay } from "@/lib/format";
import { weekNumber } from "./dates";
import { TIPS } from "./ideas";
import { framePhoto } from "./photo";
import type { InstagramPost, PostOffer } from "./types";

/**
 * Artes do Instagram. O post inteiro é o "%" da marca: a foto é a bolinha maior, o preço a menor e a
 * barra passa entre as duas. Visual aprovado pelo Arli em 27/12/2026.
 * O ImageResponse aceita só parte do CSS: todo elemento com mais de um filho precisa de display flex.
 */
const RED = "#e61d24";
const YELLOW = "#ffcb04";
const BLACK = "#17120f";
const WHITE = "#fff";

const W = 1080;
const FEED_H = 1350;
const STORY_H = 1920;

const fonts = Promise.all(
  ([500, 700, 900] as const).map(async (weight) => ({
    name: "Rounded",
    weight,
    style: "normal" as const,
    data: await readFile(join(process.cwd(), "assets/fontes", `MPLUSRounded1c-${weight}.ttf`)),
  })),
);
// Sem isto, uma falha de leitura derrubaria o servidor antes de alguém pedir uma arte.
fonts.catch(() => {});

const abs = (style: CSSProperties): CSSProperties => ({ position: "absolute", display: "flex", ...style });

function Bar({ color, width, height = 130, left, top }: { color: string; width: number; height?: number; left: number; top: number }) {
  return <div style={abs({ left, top, width, height, borderRadius: height / 2, background: color, transform: "rotate(-45deg)" })} />;
}

function Photo({ src, size, left, top }: { src: string; size: number; left: number; top: number }) {
  return (
    <div style={abs({ left, top, width: size, height: size, borderRadius: size / 2, overflow: "hidden", background: WHITE })}>
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- vira JPEG, não página */}
      <img src={src} width={size} height={size} />
    </div>
  );
}

function Price({ offer, size, left, top, bg, fg, showOld }: { offer: PostOffer; size: number; left: number; top: number; bg: string; fg: string; showOld?: boolean }) {
  const [reais, cents] = offer.price.toFixed(2).split(".");
  const whole = Number(reais).toLocaleString("pt-BR");
  const big = (whole.length <= 2 ? 104 : whole.length === 3 ? 88 : 70) * (size / 400);
  return (
    <div style={abs({ left, top, width: size, height: size, borderRadius: size / 2, background: bg, color: fg, flexDirection: "column", alignItems: "center", justifyContent: "center" })}>
      <div style={{ display: "flex", fontSize: 40, fontWeight: 700, lineHeight: 1 }}>por R$</div>
      <div style={{ display: "flex", alignItems: "flex-start", fontWeight: 900, lineHeight: 1, letterSpacing: "-0.04em" }}>
        <div style={{ display: "flex", fontSize: big }}>{whole}</div>
        <div style={{ display: "flex", fontSize: big * 0.42, marginTop: big * 0.12 }}>,{cents}</div>
      </div>
      {showOld && offer.old_price ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", fontSize: 30, fontWeight: 700, lineHeight: 1.15, marginTop: 8 }}>
          <div style={{ display: "flex" }}>loja informa</div>
          <div style={{ display: "flex" }}>antes R$ {offer.old_price.toFixed(2).replace(".", ",")}</div>
        </div>
      ) : null}
    </div>
  );
}

/** Frase em linhas fixas. A letra diminui quando a linha é longa, para nunca passar de `width`. */
function Headline({ text, size, width, color, bottom, left = 72, accentLast }: { text: string; size: number; width: number; color: string; bottom: number; left?: number; accentLast?: string }) {
  const lines = text.split("\n");
  const longest = Math.max(...lines.map((l) => l.length), 1);
  const fontSize = Math.min(size, width / (longest * 0.62));
  return (
    <div style={abs({ left, bottom, width, flexDirection: "column", fontWeight: 900, fontSize, lineHeight: 1.02, letterSpacing: "-0.025em", color })}>
      {lines.map((line, i) => (
        <div key={i} style={{ display: "flex", whiteSpace: "nowrap", color: accentLast && i === lines.length - 1 ? accentLast : color }}>
          {line}
        </div>
      ))}
    </div>
  );
}

function Footer({ color, main = "ofertamos.com.br", small, bottom = 56, left = 72 }: { color: string; main?: string; small: string; bottom?: number; left?: number }) {
  return (
    <div style={abs({ left, right: 72, bottom, justifyContent: "space-between", alignItems: "center", color })}>
      <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.3 }}>
        <div style={{ display: "flex", fontSize: 34, fontWeight: 900 }}>{main}</div>
        <div style={{ display: "flex", fontSize: 24, fontWeight: 500 }}>{small}</div>
      </div>
      <div style={{ display: "flex", fontSize: 36, fontWeight: 900 }}>@ofertamos</div>
    </div>
  );
}

interface Look {
  bg: string;
  bar: string;
  dot: string;
  price: string;
  text: string;
}
const LOOKS = {
  red: { bg: RED, bar: YELLOW, dot: WHITE, price: RED, text: WHITE },
  white: { bg: WHITE, bar: YELLOW, dot: RED, price: WHITE, text: BLACK },
  black: { bg: BLACK, bar: RED, dot: YELLOW, price: BLACK, text: WHITE },
} satisfies Record<string, Look>;

async function deal(offer: PostOffer, headline: string, look: Look, sold: string, showOld = false): Promise<ReactNode> {
  return (
    <div style={{ display: "flex", width: W, height: FEED_H, background: look.bg, position: "relative" }}>
      <Bar color={look.bar} width={900} left={428} top={572} />
      <Photo src={await framePhoto(offer, 760)} size={760} left={-40} top={-30} />
      <Price offer={offer} size={400} left={624} top={690} bg={look.dot} fg={look.price} showOld={showOld} />
      <Headline text={headline} size={80} width={560} color={look.text} bottom={172} />
      <Footer color={look.text} small={sold} />
    </div>
  );
}

async function story(offer: PostOffer, headline: string, look: Look, sold: string): Promise<ReactNode> {
  return (
    <div style={{ display: "flex", width: W, height: STORY_H, background: look.bg, position: "relative" }}>
      <Bar color={look.bar} width={1000} height={150} left={454} top={846} />
      <Photo src={await framePhoto(offer, 900)} size={900} left={-60} top={240} />
      <Price offer={offer} size={440} left={580} top={1010} bg={look.dot} fg={look.price} />
      <Headline text={headline} size={92} width={500} color={look.text} bottom={370} />
      {/* O Instagram cobre o topo e o rodapé do story com os botões dele. */}
      <Footer color={look.text} main="Link no perfil" small={sold} bottom={250} />
    </div>
  );
}

async function cover(offers: PostOffer[], headline: string): Promise<ReactNode> {
  return (
    <div style={{ display: "flex", width: W, height: FEED_H, background: YELLOW, position: "relative" }}>
      <Bar color={RED} width={1223} left={100} top={267} />
      <Photo src={await framePhoto(offers[0], 560)} size={560} left={-50} top={-40} />
      <Photo src={await framePhoto(offers[1] ?? offers[0], 430)} size={430} left={690} top={500} />
      <Headline text={headline} size={112} width={640} color={BLACK} bottom={172} />
      <Footer color={BLACK} small={`${offers.length} achados. Arraste para o lado`} />
    </div>
  );
}

async function versus(a: PostOffer, b: PostOffer, headline: string): Promise<ReactNode> {
  return (
    <div style={{ display: "flex", width: W, height: FEED_H, background: YELLOW, position: "relative" }}>
      <svg width={W} height={FEED_H} viewBox={`0 0 ${W} ${FEED_H}`} style={{ position: "absolute", left: 0, top: 0 }}>
        <polygon points={`0,0 ${W},0 0,${FEED_H}`} fill={RED} />
      </svg>
      <Photo src={await framePhoto(a, 540)} size={540} left={50} top={230} />
      <Photo src={await framePhoto(b, 540)} size={540} left={490} top={640} />
      <Headline text={headline} size={92} width={820} color={WHITE} bottom={1160} />
      <div style={abs({ left: 640, top: 210, fontSize: 180, fontWeight: 900, color: WHITE, lineHeight: 1 })}>A</div>
      <div style={abs({ left: 340, top: 980, fontSize: 180, fontWeight: 900, color: BLACK, lineHeight: 1 })}>B</div>
      <Footer color={BLACK} left={150} small="Comente A ou B. Preços na legenda" />
    </div>
  );
}

function coupons(headline: string): ReactNode {
  return (
    <div style={{ display: "flex", width: W, height: FEED_H, background: YELLOW, position: "relative" }}>
      <Bar color={WHITE} width={1000} left={40} top={405} />
      <div style={abs({ left: 72, top: 80, width: 300, height: 300, borderRadius: 150, background: RED })} />
      <div style={abs({ left: 708, top: 560, width: 300, height: 300, borderRadius: 150, background: RED })} />
      <Headline text={headline} size={112} width={936} color={BLACK} bottom={190} />
      <Footer color={BLACK} main="ofertamos.com.br/cupons" small={`Lista conferida em ${COUPONS_CHECKED_AT.slice(0, 5)}`} />
    </div>
  );
}

function tip(day: string, headline: string): ReactNode {
  const { steps } = tipOf(day);
  const [first, second = ""] = headline.split("\n");
  const size = Math.min(150, 936 / (Math.max(first.length, 1) * 0.56));
  return (
    <div style={{ display: "flex", width: W, height: FEED_H, background: WHITE, position: "relative" }}>
      <Bar color={YELLOW} width={420} height={70} left={800} top={1010} />
      <div style={abs({ left: 72, top: 84, flexDirection: "column", fontWeight: 900, letterSpacing: "-0.025em", lineHeight: 1.1 })}>
        <div style={{ display: "flex", fontSize: size, color: RED }}>{first}</div>
        <div style={{ display: "flex", fontSize: 92, color: BLACK }}>{second}</div>
      </div>
      <div style={abs({ left: 72, top: 440, width: 936, flexDirection: "column", color: BLACK })}>
        {steps.map(([title, text], i) => (
          <div key={i} style={{ display: "flex", marginBottom: 52 }}>
            <div style={{ display: "flex", flexShrink: 0, width: 112, height: 112, borderRadius: 56, marginRight: 36, alignItems: "center", justifyContent: "center", fontSize: 64, fontWeight: 900, background: i === 1 ? RED : YELLOW, color: i === 1 ? WHITE : BLACK }}>
              {i + 1}
            </div>
            <div style={{ display: "flex", flexDirection: "column", width: 780, lineHeight: 1.28 }}>
              <div style={{ display: "flex", fontSize: 48, fontWeight: 900 }}>{title}</div>
              <div style={{ display: "flex", fontSize: 44, fontWeight: 500 }}>{text}</div>
            </div>
          </div>
        ))}
      </div>
      <Footer color={BLACK} small="Salve para a próxima compra" />
    </div>
  );
}

export function tipOf(day: string) {
  return TIPS[weekNumber(day) % TIPS.length];
}

/** O reel tem as mesmas páginas do carrossel: servem de prévia até o vídeo ficar pronto. */
const hasPages = (template: InstagramPost["template"]) => template === "lista" || template === "reel";

/** Quantas imagens o post tem: no carrossel, a capa e uma por oferta. */
export function pageCount(post: Pick<InstagramPost, "template" | "offers">): number {
  return hasPages(post.template) ? post.offers.length + 1 : 1;
}

async function page(post: InstagramPost, index: number): Promise<ReactNode> {
  const { offers, headline } = post;
  const sold = `Vendido na Shopee. Preço de ${formatDay(post.scheduled_at)}, pode mudar.`;
  switch (post.template) {
    case "dica":
      return tip(post.day, headline);
    case "cupons":
      return coupons(headline);
    case "ab":
      return versus(offers[0], offers[1], headline);
    case "queima":
      return deal(offers[0], headline, LOOKS.black, sold, true);
    case "brasil":
      return deal(offers[0], headline, LOOKS.white, sold);
    case "achado":
      return deal(offers[0], headline, LOOKS.red, sold);
    case "story":
      return story(offers[0], headline, post.slot === "story-1" ? LOOKS.red : LOOKS.white, sold);
    case "reel":
    case "lista": {
      if (index === 0) return cover(offers, headline);
      const offer = offers[index - 1];
      return deal(offer, offer.headline, index % 2 ? LOOKS.red : LOOKS.white, sold);
    }
  }
}

/** Uma imagem do post em JPEG, o único formato de foto que a API do Instagram aceita. */
export async function renderPage(post: InstagramPost, index: number): Promise<Buffer> {
  const image = new ImageResponse(<>{await page(post, index)}</>, {
    width: W,
    height: post.template === "story" ? STORY_H : FEED_H,
    fonts: await fonts,
  });
  return sharp(Buffer.from(await image.arrayBuffer())).jpeg({ quality: 92 }).toBuffer();
}

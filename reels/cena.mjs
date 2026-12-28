import { readFile } from "node:fs/promises";

/**
 * Cena do reel como página: `render(t)` desenha o instante `t`, em segundos, sempre igual.
 * Visual aprovado pelo Arli em 27/12/2026: o "%" da marca, com a foto na bolinha maior e o preço na menor.
 */
const RED = "#e61d24";
const YELLOW = "#ffcb04";
const BLACK = "#17120f";
const WHITE = "#fff";
const LOOKS = [
  { bg: RED, bar: YELLOW, dot: WHITE, price: RED, text: WHITE },
  { bg: YELLOW, bar: RED, dot: RED, price: WHITE, text: BLACK },
  { bg: BLACK, bar: YELLOW, dot: YELLOW, price: BLACK, text: WHITE },
];

const escape = (text) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const lines = (text) =>
  text
    .split("\n")
    .map((line) => `<span class="line"><span>${escape(line)}</span></span>`)
    .join("");

const product = ({ headline, price, photo }, i) => {
  const look = LOOKS[i % LOOKS.length];
  const [reais, cents] = price.toFixed(2).split(".");
  return `<section class="product" style="background:${look.bg};color:${look.text}">
    <div class="bar" style="background:${look.bar}"></div>
    <img class="photo" src="${photo}">
    <div class="price" style="background:${look.dot};color:${look.price}">
      <small>por R$</small><b class="d${reais.length}">${Number(reais).toLocaleString("pt-BR")}<i>,${cents}</i></b>
    </div>
    <h1>${lines(headline)}</h1>
  </section>`;
};

export async function scenePage({ cover, note, products }, times, seconds) {
  const fonts = await Promise.all(
    [500, 700, 900].map(async (weight) => {
      const data = await readFile(new URL(`../assets/fontes/MPLUSRounded1c-${weight}.ttf`, import.meta.url), "base64");
      return `@font-face{font-family:R;font-weight:${weight};src:url(data:font/ttf;base64,${data})}`;
    }),
  );
  return `<!doctype html><meta charset="utf-8"><style>${fonts.join("")}
* { margin: 0; box-sizing: border-box }
body { width: 1080px; height: 1920px; overflow: hidden; font-family: R; background: ${BLACK} }
section { position: absolute; inset: 0; overflow: hidden }
.bar { position: absolute; width: 1000px; height: 150px; border-radius: 75px; left: 560px; top: 1060px; transform-origin: 75px 50%; transform: rotate(-45deg) }
.photo { position: absolute; width: 860px; height: 860px; border-radius: 50%; left: -30px; top: 210px; background: ${WHITE} }
.price { position: absolute; width: 400px; height: 400px; border-radius: 50%; left: 600px; top: 840px; display: flex; flex-direction: column; align-items: center; justify-content: center; font-weight: 900; line-height: 1 }
.price small { font-size: 42px; font-weight: 700 }
.price b { font-size: 110px; letter-spacing: -.04em }
.price .d3 { font-size: 92px }
.price .d4 { font-size: 74px }
.price i { font-style: normal; font-size: 48px; letter-spacing: 0; vertical-align: 30px }
h1 { position: absolute; left: 72px; font-weight: 900; font-size: 96px; line-height: 1.05; letter-spacing: -.025em }
.product h1 { bottom: 460px; font-size: 92px }
.line { display: block; overflow: hidden; white-space: nowrap; width: max-content; padding-bottom: .15em; margin-bottom: -.15em }
.line > span { display: inline-block }
#site { position: absolute; left: 72px; top: 225px; font-size: 38px; font-weight: 900; z-index: 9; color: ${WHITE}; background: ${BLACK}; padding: 10px 24px; border-radius: 40px }
#note { position: absolute; left: 72px; top: 1480px; font-size: 30px; font-weight: 500; z-index: 9 }
#open, #end { background: ${YELLOW}; color: ${BLACK} }
#end .dot { position: absolute; border-radius: 50%; background: ${RED}; width: 300px; height: 300px }
#end p { position: absolute; left: 72px; top: 1290px; font-weight: 700; font-size: 56px }
</style>
${products.map(product).join("")}
<section id="open">
  <div class="bar" style="background:${RED};top:600px;left:330px"></div>
  <h1 style="font-size:170px;top:760px">${lines(cover)}</h1>
</section>
<section id="end">
  <div class="dot" style="left:130px;top:330px"></div><div class="dot" style="left:650px;top:760px"></div>
  <div class="bar" style="background:${WHITE};width:920px;height:130px;left:80px;top:630px;transform-origin:50% 50%"></div>
  <h1 style="top:1130px;font-size:104px">${lines("ofertamos.com.br")}</h1>
  <p>@ofertamos<br>Qual você levaria?</p>
</section>
<div id="site">ofertamos.com.br &nbsp; @ofertamos</div>
<div id="note">${escape(note)}</div>
<script>(${player})(${JSON.stringify({ times, seconds, colors: products.map((_, i) => LOOKS[i % LOOKS.length].text) })})</script>`;
}

/** Roda dentro da página. */
function player({ times, seconds, colors }) {
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const out = (x) => 1 - Math.pow(1 - clamp(x), 4);
  const inOut = (x) => ((x = clamp(x)) < 0.5 ? 4 * x ** 3 : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const all = (root, q) => [...root.querySelectorAll(q)];
  const [open, end, site, note] = ["open", "end", "site", "note"].map((id) => document.getElementById(id));
  const products = all(document, ".product");

  // A letra diminui até a frase caber: na largura da tela e, ao lado do preço, sem encostar nele.
  const fit = (h1, right, avoid) => {
    const fits = () =>
      all(h1, ".line").every((line) => {
        const r = line.getBoundingClientRect();
        return r.right <= (avoid && r.top < avoid.bottom - 25 ? avoid.left : right);
      });
    for (let size = parseFloat(getComputedStyle(h1).fontSize); size > 30 && !fits(); size -= 2) h1.style.fontSize = `${size}px`;
  };
  fit(open.querySelector("h1"), 1020);
  for (const p of products) fit(p.querySelector("h1"), 960, { left: 545, bottom: 1240 });

  // Cada cena começa um pouco antes da fala, e o preço entra junto com o preço falado.
  const starts = times.slice(1).map((l) => l.start - 0.1);
  const first = starts[0];
  const last = starts.at(-1);

  const reveal = (root, t) => all(root, ".line > span").forEach((e, i) => (e.style.transform = `translateY(${135 * (1 - out((t - i * 0.09) / 0.5))}%)`));
  const wipe = (amount, x, y) => `circle(${150 * inOut(amount)}% at ${x}% ${y}%)`;
  const show = (e, on) => (e.style.visibility = on ? "visible" : "hidden");

  window.render = (t) => {
    reveal(open, t + 0.6);
    open.querySelector(".bar").style.width = `${300 + 700 * out(t / 0.9)}px`;
    open.style.zIndex = 5;
    show(open, t <= first + 0.3);
    open.style.clipPath = wipe(1 - (t - first + 0.3) / 0.6, 20, 80);

    products.forEach((p, i) => {
      const length = starts[i + 1] - starts[i];
      const u = t - starts[i];
      const on = u > -0.4 && u < length + 0.4;
      show(p, on);
      if (!on) return;
      p.style.zIndex = i + 1;
      p.style.clipPath = i === 0 ? "none" : wipe((u + 0.3) / 0.6, 80, 20);
      p.querySelector(".bar").style.width = `${150 + 850 * out(u / 0.7)}px`;
      p.querySelector(".photo").style.transform = `translateX(${-700 * (1 - out((u + 0.1) / 0.7))}px) scale(${1 + 0.07 * clamp(u / length)})`;
      const price = times[i + 1].price - 0.1 - starts[i];
      p.querySelector(".price").style.transform = `translateX(${600 * (1 - out((u - price) / 0.5))}px)`;
      reveal(p, u - 0.25);
    });

    const u = t - last;
    end.style.zIndex = 6;
    show(end, u > -0.3);
    end.style.clipPath = wipe((u + 0.3) / 0.6, 20, 80);
    reveal(end, u - 0.3);
    const [a, b] = all(end, ".dot");
    a.style.transform = `translateY(${-700 * (1 - out((u - 0.05) / 0.6))}px)`;
    b.style.transform = `translateY(${1200 * (1 - out((u - 0.15) / 0.6))}px)`;
    end.querySelector(".bar").style.clipPath = `inset(0 ${50 * (1 - out((u - 0.3) / 0.6))}% round 65px)`;

    show(site, t <= last - 0.1);
    show(note, t > first + 0.2 && t < last - 0.1);
    const now = starts.findLastIndex((s) => t > s);
    note.style.color = colors[Math.min(Math.max(now, 0), colors.length - 1)];
  };
  window.seconds = seconds;
}

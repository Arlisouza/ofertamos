import { readFile } from "node:fs/promises";

/**
 * Assinatura animada que fecha todo vídeo: o "%" se monta grande no meio da tela, vai para o lugar dele
 * no logotipo e as letras saem de trás. O desenho é o arquivo oficial da marca, sem redesenhar nada.
 *
 * Para gerar só a assinatura, use `node gerar.mjs assinatura vertical saida.mp4` (ou `horizontal`).
 */
const RED = "#e61d24";
const YELLOW = "#ffcb04";
const BLACK = "#17120f";

/**
 * Rodapé dos posts de feed (src/lib/instagram/art.tsx): site à esquerda, perfil à direita, na cor do texto.
 * No vídeo em pé ele sobe e recua da direita, porque o Instagram cobre essas beiradas com a legenda e os botões.
 */
export function footer(color, small = "", tall = true) {
  const place = tall ? "left:72px;right:120px;top:1452px" : "left:72px;right:72px;bottom:56px";
  return `<footer style="position:absolute;${place};display:flex;justify-content:space-between;align-items:center;color:${color};line-height:1.3">
    <div><div style="font-size:38px;font-weight:900">ofertamos.com.br</div>${small && `<div style="font-size:27px;font-weight:500">${small}</div>`}</div>
    <div style="font-size:40px;font-weight:900">@ofertamos</div>
  </footer>`;
}

/** `width` e `height` são as medidas da tela. */
export async function logoScene({ width, height }) {
  const svg = await readFile(new URL("../public/marca/ofertamos-logo.svg", import.meta.url), "utf8");
  const [defs, body] = [svg.match(/<defs>[\s\S]*?<\/defs>/)[0], svg.slice(svg.indexOf("</defs>"))];
  // Na ordem do arquivo: a barra, as duas bolinhas e as letras de "Ofertamos", da última para a primeira.
  const letters = body.match(/<path[^>]*\/>/g).slice(3).reverse();
  if (letters.length !== 9) throw new Error("O logotipo mudou: confira a ordem das letras em logo.mjs.");
  const domain = body.match(/<g [\s\S]*<\/g>/)[0];
  const scale = Math.min((width * 0.86) / 680, (height * 0.42) / 148);
  const y = height * (height > width ? 0.42 : 0.46);
  return `<section id="end" data-scale="${scale}" data-x="${width / 2}" data-y="${y}">
  <style>
    #end { background: ${YELLOW} }
    #end .paper { position: absolute; inset: 0; background: #fff }
    #end svg.logo-tela { position: absolute; left: 0; top: 0 }
  </style>
  <div class="paper"></div>
  <svg class="logo-tela" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}">${defs}
    <clipPath id="domain"><rect x="560" y="336" width="220" height="50"/></clipPath>
    <g class="logo">
      ${letters.map((path) => `<g class="letter">${path}</g>`).join("")}
      <g clip-path="url(#domain)"><g class="domain">${domain}</g></g>
      <g class="mark">
        <line x1="85.14" y1="329.73" stroke="${YELLOW}" stroke-width="16.41" stroke-linecap="round"/>
        <circle cx="98.5" cy="255.32" r="21.91" fill="${RED}"/><circle cx="159.37" cy="315.82" r="21.91" fill="${RED}"/>
      </g>
    </g>
  </svg>
  ${footer(BLACK, "", height > width)}
</section>`;
}

/** Roda dentro da página: devolve a função que desenha o instante `u` da assinatura. */
export function logoPlayer(end) {
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const out = (x) => 1 - Math.pow(1 - clamp(x), 4);
  const inOut = (x) => ((x = clamp(x)) < 0.5 ? 4 * x ** 3 : 1 - Math.pow(-2 * x + 2, 3) / 2);
  // Passa um pouco do ponto e volta.
  const back = (x) => 1 + 2.4 * Math.pow(clamp(x) - 1, 3) + 1.4 * Math.pow(clamp(x) - 1, 2);
  const mix = (a, b, x) => a + (b - a) * x;
  const { scale, x, y } = Object.fromEntries(Object.entries(end.dataset).map(([k, v]) => [k, Number(v)]));
  const q = (s) => end.querySelector(s);
  const letters = [...end.querySelectorAll(".letter")].map((e) => ({ e, box: e.getBBox() }));
  const [dotA, dotB] = end.querySelectorAll("circle");
  const bar = q("line");
  // Centros do logotipo inteiro e só do "%", nas medidas do arquivo.
  const LOGO = [415.7, 299];
  const MARK = [129, 285.8];
  const BIG = 2.6;
  q(".logo").setAttribute("transform", `translate(${x} ${y}) scale(${scale}) translate(${-LOGO[0]} ${-LOGO[1]})`);

  return (u) => {
    q(".paper").style.clipPath = `circle(${150 * inOut((u + 0.12) / 0.6)}% at 20% 80%)`;

    const far = 420;
    dotA.setAttribute("transform", `translate(0 ${-far * (1 - back((u - 0.1) / 0.5))})`);
    dotB.setAttribute("transform", `translate(0 ${far * (1 - back((u - 0.2) / 0.5))})`);
    const drawn = out((u - 0.42) / 0.4);
    bar.style.visibility = u > 0.42 ? "visible" : "hidden";
    bar.setAttribute("x2", mix(85.14, 172.93, drawn));
    bar.setAttribute("y2", mix(329.73, 241.94, drawn));

    const go = inOut((u - 0.85) / 0.55);
    const size = mix(BIG, 1, go);
    const [mx, my] = [mix(LOGO[0], MARK[0], go), mix(LOGO[1], MARK[1], go)];
    q(".mark").setAttribute("transform", `translate(${mx} ${my}) scale(${size}) translate(${-MARK[0]} ${-MARK[1]})`);

    letters.forEach(({ e, box }, i) => {
      const at = (u - 1.16 - i * 0.045) / 0.45;
      const [cx, foot] = [box.x + box.width / 2, 325];
      e.style.visibility = at > 0 ? "visible" : "hidden";
      e.setAttribute("transform", `translate(${cx - 60 * (1 - out(at))} ${foot}) scale(${Math.max(0.001, back(at))}) translate(${-cx} ${-foot})`);
    });
    q(".domain").setAttribute("transform", `translate(0 ${-50 * (1 - out((u - 1.6) / 0.45))})`);
    const p = q("footer");
    p.style.opacity = clamp((u - 1.8) / 0.3);
    p.style.transform = `translateY(${40 * (1 - out((u - 1.8) / 0.5))}px)`;
  };
}

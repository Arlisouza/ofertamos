/**
 * Gera o vídeo dos reels do Instagram: busca o roteiro no site, grava a voz, filma a cena e devolve o MP4.
 *
 *   SITE_URL=... CRON_SECRET=... node gerar.mjs      reels que estão na fila
 *   node gerar.mjs exemplo.json saida.mp4            um roteiro local, sem falar com o site
 *   node gerar.mjs assinatura vertical saida.mp4     só o logotipo animado (ou "horizontal"), sem som
 */
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { availableParallelism, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { fontFaces, scenePage } from "./cena.mjs";
import { logoPlayer, logoScene } from "./logo.mjs";

const FPS = 30;
/** Sobra depois da última palavra, para dar tempo de ler o endereço. */
const TAIL = 1;
/** Trava para um erro no site não prender o workflow no mesmo reel. */
const MAX_JOBS = 4;

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit" });
    child.on("error", reject);
    child.on("close", resolve);
  });
}

/** Devolve os tempos das falas, ou o motivo quando nenhuma gravação ficou certa. */
async function recordVoice(job, dir) {
  await writeFile(join(dir, "roteiro.json"), JSON.stringify({ lines: job.lines, take: job.take }));
  const code = await run(process.env.PYTHON ?? "python3", [fileURLToPath(new URL("voz.py", import.meta.url)), join(dir, "roteiro.json"), dir]);
  if (code === 3) return { error: await readFile(join(dir, "motivo.txt"), "utf8") };
  if (code !== 0) throw new Error(`A gravação da voz falhou (código ${code}).`);
  return JSON.parse(await readFile(join(dir, "tempos.json"), "utf8"));
}

/** Fotografa cada quadro de uma página que tem `render(t)`. */
async function film(html, total, dir, size = { width: 1080, height: 1920 }) {
  const path = process.env.CHROME_PATH;
  const browser = await chromium.launch(path ? { executablePath: path } : { channel: "chrome" });
  await mkdir(join(dir, "quadros"));
  try {
    const frames = Math.round(total * FPS);
    let next = 0;
    const worker = async () => {
      const page = await browser.newPage({ viewport: size });
      page.on("pageerror", (err) => console.error("Erro na cena:", err.message));
      await page.setContent(html, { waitUntil: "load" });
      while (next < frames) {
        const frame = next++;
        await page.evaluate((t) => window.render(t), frame / FPS);
        await page.screenshot({ path: join(dir, "quadros", `${String(frame).padStart(4, "0")}.jpg`), type: "jpeg", quality: 93 });
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, worker));
  } finally {
    await browser.close();
  }
}

async function encode(dir, file, voice = true) {
  const code = await run("ffmpeg", [
    "-v", "error", "-y",
    "-framerate", String(FPS), "-i", join(dir, "quadros", "%04d.jpg"),
    ...(voice ? ["-i", join(dir, "voz.wav")] : []),
    // As telas saem em JPEG (faixa completa, bt601); o vídeo em HD é bt709.
    "-vf", "scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p",
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
    "-c:v", "libx264", "-preset", "medium", "-crf", "18",
    ...(voice ? ["-af", `loudnorm=I=-16:TP=-1.5,apad=pad_dur=${TAIL}`, "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2", "-shortest"] : []),
    "-movflags", "+faststart", file,
  ]);
  if (code !== 0) throw new Error(`O ffmpeg falhou (código ${code}).`);
}

/** Grava o MP4 em `file`. Devolve o motivo quando a voz não saiu certa. */
async function make(job, file) {
  const dir = await mkdtemp(join(tmpdir(), "reel-"));
  try {
    const voice = await recordVoice(job, dir);
    if (voice.error) return voice.error;
    const total = voice.seconds + TAIL;
    await film(await scenePage(job, voice.lines, total), total, dir);
    await encode(dir, file);
    return null;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/** O logotipo animado sozinho, para fechar vídeos feitos fora daqui. */
async function signature(shape, file) {
  const size = shape === "horizontal" ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 };
  const dir = await mkdtemp(join(tmpdir(), "assinatura-"));
  try {
    const html = `<!doctype html><meta charset="utf-8"><style>${await fontFaces()}
* { margin: 0 } body { overflow: hidden; font-family: R; background: #ffcb04 } section { position: absolute; inset: 0; overflow: hidden }</style>
${await logoScene(size)}<script>window.render = (${logoPlayer})(document.getElementById("end"))</script>`;
    await film(html, 4, dir, size);
    await encode(dir, file, false);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function call(path, init = {}) {
  const res = await fetch(new URL(path, process.env.SITE_URL), {
    ...init,
    headers: { ...init.headers, Authorization: `Bearer ${process.env.CRON_SECRET}` },
    signal: AbortSignal.timeout(180_000),
  });
  if (!res.ok && res.status !== 409) throw new Error(`O site respondeu ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res;
}

async function queue() {
  for (let i = 0; i < MAX_JOBS; i++) {
    const job = await (await call("/api/instagram/reels")).json();
    if (!job) return console.log("Nenhum reel na fila.");
    console.log(`Gerando o reel "${job.cover.replaceAll("\n", " ")}"`);
    const file = join(tmpdir(), `${job.key}.mp4`);
    const error = await make(job, file);
    const res = await call(`/api/instagram/reels/${job.id}?key=${job.key}`, {
      method: "POST",
      headers: { "Content-Type": error ? "text/plain; charset=utf-8" : "video/mp4" },
      body: error ?? (await readFile(file)),
    });
    console.log(res.status === 409 ? "O post mudou enquanto o vídeo era feito." : (error ?? "Vídeo enviado para aprovação."));
  }
}

const [script, output, file] = process.argv.slice(2);
if (script === "assinatura") {
  await signature(output, file);
} else if (script) {
  const error = await make(JSON.parse(await readFile(script, "utf8")), output);
  if (error) throw new Error(error);
} else {
  await queue();
}

"""Grava a locução de um reel e mede quando cada fala começa.

Uso: python voz.py roteiro.json pasta-de-saida
Sai com código 3, e o motivo na saída, se nenhuma gravação disser o roteiro certo.
"""

import difflib
import io
import json
import os
import re
import sys
import urllib.request
from pathlib import Path

import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel
from num2words import num2words
from scipy.signal import resample_poly

# A voz é a brasileira do Google, gravada pelo site (src/lib/instagram/voice.ts), que tem o acesso a ela.
# As anteriores, feitas aqui, puxavam para o português de Portugal (recusadas em 28/12/2026).
# Cada gravação do mesmo texto sai um pouco diferente, então basta pedir de novo.
ATTEMPTS = 4
RATE = 24000
LISTENER = os.environ.get("MODELO_ESCUTA", "Systran/faster-whisper-small")
LISTENER_REVISION = "536b0662742c02347bc0e980a01041f333bce120"

# A transcrição erra uma ou outra palavra ("Afertamos"), por isso o texto não precisa bater por inteiro.
MIN_MATCH = 0.85
MAX_SILENCE = 1.5
SILENT_WORDS = {"r", "real", "reais", "centavo", "centavos", "e"}


def words(text: str) -> list[str]:
    """Palavras comparáveis: minúsculas, com os números por extenso."""
    # A transcrição escreve o endereço como ".com.br".
    text = re.sub(r"\.(?=com|br)", " ponto ", text.lower())
    text = re.sub(r"\d+", lambda n: f" {num2words(int(n.group()), lang='pt_BR')} ", text)
    same = {"pra": "para", "pras": "para as", "pro": "para o", "pros": "para os", "quatorze": "catorze"}
    return " ".join(same.get(w, w) for w in re.findall(r"[a-zà-ú]+", text)).split()


def listen(model: WhisperModel, audio: np.ndarray) -> list[tuple[str, float, float]]:
    audio = resample_poly(audio, 2, 3).astype(np.float32)  # O modelo ouve em 16 kHz.
    segments, _ = model.transcribe(audio, language="pt", word_timestamps=True)
    return [(w, word.start, word.end) for s in segments for word in s.words for w in words(word.word)]


def alike(said: list[str], heard: list[str]) -> bool:
    """Compara letra a letra: a transcrição junta e separa palavras ("sem fio nenhum" vira "sem filme um")."""
    a, b = ("".join(w for w in line if w not in SILENT_WORDS) for line in (said, heard))
    return difflib.SequenceMatcher(None, a, b, autojunk=False).ratio() >= MIN_MATCH


def align(lines: list[dict], heard: list[tuple[str, float, float]]) -> list[dict]:
    """Começo de cada fala e do preço dela. Levanta ValueError se o que se ouve não é o roteiro."""
    # "Treze reais e noventa" é ouvido como "13,90 reais" ou "R$ 13,90": sem o "e" e o "reais", ficam só os
    # números, na mesma ordem.
    def spoken(text: str) -> list[str]:
        return [w for w in words(text) if w not in SILENT_WORDS]

    heard = [h for h in heard if h[0] not in SILENT_WORDS]
    script: list[str] = []
    marks = []
    for line in lines:
        before, price, _ = line["text"].partition(line["price"]) if line["price"] else (line["text"], "", "")
        start = len(script)
        at = start + len(spoken(before))
        script += spoken(line["text"])
        marks.append((start, at, at + len(spoken(price)), len(script), line))

    match = difflib.SequenceMatcher(a=script, b=[w for w, *_ in heard], autojunk=False)
    where = {a + i: b + i for a, b, size in match.get_matching_blocks() for i in range(size)}

    times = []
    for start, price_at, price_end, end, line in marks:
        found = [i for i in range(start, end) if i in where]
        after = max((h for i, h in where.items() if i < start), default=-1) + 1
        until = min((h for i, h in where.items() if i >= end), default=len(heard))
        if not found or (len(found) < MIN_MATCH * (end - start) - 1 and not alike(script[start:end], [w for w, *_ in heard[after:until]])):
            raise ValueError(f'a voz não disse direito "{line["text"]}"')
        entry = {"start": heard[where[found[0]]][1], "price": None}
        if line["price"]:
            numbers = range(price_at, price_end)
            if any(i not in where for i in numbers):
                raise ValueError(f'a voz não disse direito o preço "{line["price"]}"')
            first, last = where[numbers[0]], where[numbers[-1]]
            if last - first + 1 != len(numbers):
                raise ValueError(f'a voz mudou o preço "{line["price"]}"')
            entry["price"] = heard[first][1]
        times.append(entry)
    if any(b["start"] <= a["start"] for a, b in zip(times, times[1:])):
        raise ValueError("as falas saíram fora de ordem")
    return times


def trim(audio: np.ndarray) -> np.ndarray:
    """Tira o silêncio das pontas e recusa gravação com uma pausa longa no meio."""
    step = RATE // 50
    level = np.array([np.sqrt(np.mean(audio[i : i + step] ** 2)) for i in range(0, len(audio) - step, step)])
    loud = np.flatnonzero(level > level.max() * 0.03)
    if np.diff(loud).max(initial=0) * 0.02 > MAX_SILENCE:
        raise ValueError("a gravação ficou com uma pausa longa")
    return audio[max(0, loud[0] - 3) * step : (loud[-1] + 8) * step]


def say(text: str) -> np.ndarray:
    request = urllib.request.Request(
        f"{os.environ['SITE_URL']}/api/instagram/voz",
        data=json.dumps({"text": text}).encode(),
        headers={"Authorization": f"Bearer {os.environ['CRON_SECRET']}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(request, timeout=120) as response:
        return read(io.BytesIO(response.read()))


def read(file: io.BytesIO | str) -> np.ndarray:
    audio, rate = sf.read(file, dtype="float32")
    if rate != RATE or audio.ndim != 1:
        raise RuntimeError(f"Esperava som mono de {RATE} Hz.")
    return audio


def main() -> None:
    script = json.loads(Path(sys.argv[1]).read_text())
    out = Path(sys.argv[2])
    text = " ".join(line["text"] for line in script["lines"])
    # O roteiro de exemplo traz a gravação pronta, para ser testado sem falar com o site.
    recording = script.get("recording")

    revision = {} if Path(LISTENER).exists() else {"revision": LISTENER_REVISION}
    listener = WhisperModel(LISTENER, device="cpu", compute_type="int8", **revision)

    reason = ""
    attempts = 1 if recording else ATTEMPTS
    for attempt in range(attempts):
        audio = read(recording) if recording else say(text)
        try:
            audio = trim(audio)
            sf.write(out / "voz.wav", audio, RATE)
            heard = listen(listener, audio)
            print("ouvido:", " ".join(w for w, *_ in heard), flush=True)
            times = align(script["lines"], heard)
        except ValueError as err:
            reason = str(err)
            print(f"tentativa {attempt + 1}: {reason}", flush=True)
            continue
        (out / "tempos.json").write_text(json.dumps({"seconds": len(audio) / RATE, "lines": times}))
        return
    (out / "motivo.txt").write_text(f"Em {attempts} gravações, {reason}.")
    sys.exit(3)


if __name__ == "__main__":
    main()

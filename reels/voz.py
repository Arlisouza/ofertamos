"""Grava a locução de um reel e mede quando cada fala começa.

Uso: python voz.py roteiro.json pasta-de-saida
Sai com código 3, e o motivo na saída, se nenhuma gravação disser o roteiro certo.
"""

import difflib
import json
import os
import re
import sys
import types
from pathlib import Path

import numpy as np
import soundfile as sf
import torch
import torchaudio
from faster_whisper import WhisperModel
from huggingface_hub import hf_hub_download
from num2words import num2words

# O kokoro importa a parte de inglês do misaki, que traz pacotes pesados e não é usada aqui.
sys.modules["misaki.en"] = types.ModuleType("misaki.en")
sys.modules["misaki.en"].MToken = sys.modules["misaki.en"].G2P = object
from kokoro import KModel  # noqa: E402
from misaki.espeak import EspeakG2P  # noqa: E402

# Voz sintética feminina do Kokoro. Os sons vêm do espeak em "pt-br", por isso o sotaque é sempre o do Brasil.
# O modelo anterior imitava uma gravação e, conforme o texto, puxava para Portugal (recusado em 28/12/2026).
VOICE_REPO = "hexgrad/Kokoro-82M"
VOICE_REVISION = "f3ff3571791e39611d31c381e3a41a3af07b4987"
VOICE = "pf_dora"
# A voz é sempre igual para o mesmo texto: outra velocidade é o que dá uma gravação diferente.
SPEEDS = (1.08, 1.04, 1.12, 1.0)
PAUSE = 0.23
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


def listen(model: WhisperModel, audio: np.ndarray, rate: int) -> list[tuple[str, float, float]]:
    audio = torchaudio.functional.resample(torch.from_numpy(audio), rate, 16000).numpy()
    segments, _ = model.transcribe(audio, language="pt", word_timestamps=True)
    return [(w, word.start, word.end) for s in segments for word in s.words for w in words(word.word)]


def alike(said: list[str], heard: list[str]) -> bool:
    """Compara letra a letra: a transcrição junta e separa palavras ("sem fio nenhum" vira "sem filme um")."""
    a, b = ("".join(w for w in line if w not in SILENT_WORDS) for line in (said, heard))
    return difflib.SequenceMatcher(None, a, b, autojunk=False).ratio() >= MIN_MATCH


def align(lines: list[dict], heard: list[tuple[str, float, float]]) -> list[dict]:
    """Começo de cada fala e do preço dela. Levanta ValueError se o que se ouve não é o roteiro."""
    script: list[str] = []
    marks = []
    for line in lines:
        before, price, _ = line["text"].partition(line["price"]) if line["price"] else (line["text"], "", "")
        start = len(script)
        at = start + len(words(before))
        script += words(line["text"])
        marks.append((start, at, at + len(words(price)), len(script), line))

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
            # "R$ 16,99" é ouvido como "R 16 99": o "e" e o "reais" não aparecem, mas os números precisam bater.
            numbers = [i for i in range(price_at, price_end) if script[i] not in SILENT_WORDS]
            if any(i not in where for i in numbers):
                raise ValueError(f'a voz não disse direito o preço "{line["price"]}"')
            first, last = where[numbers[0]], where[numbers[-1]]
            extra = [w for w, *_ in heard[first : last + 1] if w not in SILENT_WORDS]
            if len(extra) != len(numbers):
                raise ValueError(f'a voz mudou o preço "{line["price"]}"')
            entry["price"] = heard[first][1]
        times.append(entry)
    if any(b["start"] <= a["start"] for a, b in zip(times, times[1:])):
        raise ValueError("as falas saíram fora de ordem")
    return times


def trim(audio: np.ndarray, rate: int) -> np.ndarray:
    """Tira o silêncio das pontas e recusa gravação com uma pausa longa no meio."""
    step = rate // 50
    level = np.array([np.sqrt(np.mean(audio[i : i + step] ** 2)) for i in range(0, len(audio) - step, step)])
    loud = np.flatnonzero(level > level.max() * 0.03)
    if np.diff(loud).max(initial=0) * 0.02 > MAX_SILENCE:
        raise ValueError("a gravação ficou com uma pausa longa")
    return audio[max(0, loud[0] - 3) * step : (loud[-1] + 8) * step]


class Speaker:
    def __init__(self) -> None:
        get = lambda name: hf_hub_download(VOICE_REPO, name, revision=VOICE_REVISION)
        self.phonemes = EspeakG2P(language="pt-br")
        self.model = KModel(config=get("config.json"), model=get("kokoro-v1_0.pth")).eval()
        self.voice = torch.load(get(f"voices/{VOICE}.pt"), weights_only=True)
        self.rate = 24000

    def say(self, text: str, speed: float) -> np.ndarray:
        """Uma frase por vez, com uma pausa curta entre elas."""
        parts = []
        for sentence in re.split(r"(?<=[.!?])\s+", text):
            sounds = self.phonemes(sentence)
            with torch.inference_mode():
                parts.append(self.model(sounds, self.voice[len(sounds) - 1], speed).numpy())
            parts.append(np.zeros(int(PAUSE * self.rate)))
        return np.concatenate(parts).astype(np.float32)


def main() -> None:
    script = json.loads(Path(sys.argv[1]).read_text())
    out = Path(sys.argv[2])
    text = " ".join(line["text"] for line in script["lines"])
    torch.set_num_threads(os.cpu_count() or 4)

    speaker = Speaker()
    revision = {} if Path(LISTENER).exists() else {"revision": LISTENER_REVISION}
    listener = WhisperModel(LISTENER, device="cpu", compute_type="int8", **revision)

    reason = ""
    for attempt in range(len(SPEEDS)):
        # Cada "gravar outra vez" começa por outra velocidade.
        audio = speaker.say(text, SPEEDS[(script["take"] + attempt) % len(SPEEDS)])
        try:
            audio = trim(audio, speaker.rate)
            sf.write(out / "voz.wav", audio, speaker.rate)
            heard = listen(listener, audio, speaker.rate)
            print("ouvido:", " ".join(w for w, *_ in heard), flush=True)
            times = align(script["lines"], heard)
        except ValueError as err:
            reason = str(err)
            print(f"tentativa {attempt + 1}: {reason}", flush=True)
            continue
        (out / "tempos.json").write_text(json.dumps({"seconds": len(audio) / speaker.rate, "lines": times}))
        return
    (out / "motivo.txt").write_text(f"Em {len(SPEEDS)} gravações, {reason}.")
    sys.exit(3)


if __name__ == "__main__":
    main()

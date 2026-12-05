#!/usr/bin/env python3
"""把英文课的固定句子录成自然的语音，放在 public/voice/（app 读英文时优先用这些录音）。

用的是 Kokoro（https://github.com/thewh1teagle/kokoro-onnx，模型 Apache-2.0 授权），声音 af_heart。
只有加了新的字、改了句子才需要重新录：

  1. node scripts/voice-list.mjs > voice-list.json
  2. pip install kokoro-onnx soundfile numpy
  3. 下载 kokoro-v1.0.onnx 和 voices-v1.0.bin
     （https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0），放在同一个资料夹
  4. python scripts/make-voice.py voice-list.json --model 那个资料夹

已经有的录音档不会重录（--force 全部重录）；清单里没有的旧录音档会删掉。
"""

import argparse
import json
import os
import re
import sys
import time

import numpy as np
import soundfile as sf

VOICE = "af_heart"
# 比平常说话慢一点点（小孩听得清楚）；app 会照家长设定的说话速度再调快 / 调慢
SPEED = 0.9
SR = 24000
# 前后留一点点安静（毫秒）
LEAD_MS = 30
TAIL_MS = 120
# 音量：说话部分的平均音量，最大不超过 PEAK（不会破音）
TARGET_RMS = 0.17
PEAK = 0.89
# Opus 压缩（0 = 最大档、最好；1 = 最小档）：0.9 大约 37 kbps，说话很清楚
COMPRESSION = 0.9
# 自动发音念错的字，直接给音标（IPA）：rambutan 要念 ram-BOO-tən，自动的会念成 RAM-bə-tan
PHONEMES = {"rambutan": "ɹæmbˈuːtən", "rambutans": "ɹæmbˈuːtənz"}


def synth(kokoro, text: str):
    words = set(re.findall(r"[a-z]+", text.lower()))
    if not words & PHONEMES.keys():
        return kokoro.create(text, voice=VOICE, speed=SPEED, lang="en-us")
    ph = kokoro.tokenizer.phonemize(text, "en-us")
    for word, ipa in PHONEMES.items():
        if word not in words:
            continue
        auto = kokoro.tokenizer.phonemize(word, "en-us").strip(" .")
        if auto not in ph:
            raise SystemExit(f"{text!r}：找不到 {word} 的音标（{auto}）")
        ph = ph.replace(auto, ipa)
    return kokoro.create(ph, voice=VOICE, speed=SPEED, lang="en-us", is_phonemes=True)


def trim_and_level(x: np.ndarray) -> np.ndarray:
    frame = SR // 100  # 10ms
    n = len(x) // frame
    if n == 0:
        return x
    rms = np.sqrt(np.mean(x[: n * frame].reshape(n, frame) ** 2, axis=1))
    loud = rms > 0.05 * rms.max()
    first = int(np.argmax(loud))
    last = int(n - 1 - np.argmax(loud[::-1]))
    start = max(0, first * frame - LEAD_MS * SR // 1000)
    end = min(len(x), (last + 1) * frame + TAIL_MS * SR // 1000)
    y = x[start:end].astype(np.float32)
    voiced = rms[rms > 0.1 * rms.max()]
    gain = min(TARGET_RMS / max(1e-6, float(np.sqrt(np.mean(voiced**2)))), PEAK / max(1e-6, float(np.abs(y).max())))
    y = y * gain
    # 头尾 5ms 淡入淡出，不会有"啪"的一声
    fade = SR // 200
    ramp = np.linspace(0.0, 1.0, fade, dtype=np.float32)
    y[:fade] *= ramp
    y[-fade:] *= ramp[::-1]
    return y


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("list", help="voice-list.json（node scripts/voice-list.mjs 产生的）")
    ap.add_argument("--model", required=True, help="放 kokoro-v1.0.onnx 和 voices-v1.0.bin 的资料夹")
    ap.add_argument("--out", default=os.path.join(os.path.dirname(__file__), "..", "public", "voice"))
    ap.add_argument("--force", action="store_true", help="全部重录")
    args = ap.parse_args()

    with open(args.list, encoding="utf-8") as f:
        items = json.load(f)
    os.makedirs(args.out, exist_ok=True)
    wanted = {it["file"] for it in items}

    removed = 0
    for name in os.listdir(args.out):
        if name.endswith(".ogg") and name not in wanted:
            os.remove(os.path.join(args.out, name))
            removed += 1

    todo = [it for it in items if args.force or not os.path.exists(os.path.join(args.out, it["file"]))]
    print(f"{len(items)} 句，要录 {len(todo)} 句，删掉 {removed} 个旧的", flush=True)
    if not todo:
        return 0

    from kokoro_onnx import Kokoro  # 载入要几秒，没有要录的就不载入

    kokoro = Kokoro(os.path.join(args.model, "kokoro-v1.0.onnx"), os.path.join(args.model, "voices-v1.0.bin"))
    t0 = time.time()
    for i, it in enumerate(todo, 1):
        samples, sr = synth(kokoro, it["text"])
        if sr != SR:
            raise SystemExit(f"想不到的取样率 {sr}")
        y = trim_and_level(np.asarray(samples, dtype=np.float32))
        sf.write(
            os.path.join(args.out, it["file"]),
            y,
            SR,
            format="OGG",
            subtype="OPUS",
            compression_level=COMPRESSION,
        )
        if i % 50 == 0 or i == len(todo):
            print(f"  {i}/{len(todo)}（{time.time() - t0:.0f} 秒）", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())

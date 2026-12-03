#!/usr/bin/env python3
"""Генератор 2D-артів у стилі Battle Brothers через Gemini / Imagen API."""

from __future__ import annotations

import argparse
import base64
import io
import os
import sys
from collections import deque
from pathlib import Path

from PIL import Image
from google import genai
from google.genai import types

# API-ключ можна передати через змінну середовища GEMINI_API_KEY або залишити тут.
API_KEY = "AQ.Ab8RN6LBWPcHhxfNFpXjwacbX_yD6JOedaTTcbYOwgmZ7LNxkQ"
PRIMARY_MODEL = "imagen-3.0-generate-002"
FALLBACK_MODEL = "gemini-2.5-flash-image"
ASSETS_DIR = Path(__file__).resolve().parent / "assets"

ASSET_SPECS = [
    {
        "filename": "hero_militia.png",
        "remove_bg": True,
        "size": (256, 256),
        "prompt": (
            "Single waist-up medieval militia fighter bust in worn leather gambeson jacket, "
            "holding an iron-tipped spear in right hand and battered round wooden shield in left hand, "
            "Battle Brothers 2D hand-drawn dark fantasy painterly game sprite style with crisp dark ink outlines, "
            "gritty grimdark colors, slightly angled right, centered, isolated on a solid pure white #FFFFFF background, "
            "no cast shadow, no frame, no border, no text."
        ),
    },
    {
        "filename": "hero_knight.png",
        "remove_bg": True,
        "size": (256, 256),
        "prompt": (
            "Single waist-up medieval armored knight bust in weathered steel plate armor with pauldrons "
            "and a closed steel great helm, holding a heavy two-handed greatsword over shoulder, "
            "Battle Brothers 2D hand-drawn dark fantasy painterly game sprite style with crisp dark ink outlines, "
            "slightly angled right, centered, isolated on a solid pure white #FFFFFF background, "
            "no cast shadow, no frame, no border, no text."
        ),
    },
    {
        "filename": "hero_archer.png",
        "remove_bg": True,
        "size": (256, 256),
        "prompt": (
            "Single waist-up medieval hooded archer bust wearing a dark weathered cloth hood, "
            "layered leather chestpiece and quiver strap, holding a drawn wooden war bow and arrow, "
            "Battle Brothers 2D hand-drawn dark fantasy painterly game sprite style with crisp dark ink outlines, "
            "slightly angled right, centered, isolated on a solid pure white #FFFFFF background, "
            "no cast shadow, no frame, no border, no text."
        ),
    },
    {
        "filename": "enemy_bandit.png",
        "remove_bg": True,
        "size": (256, 256),
        "prompt": (
            "Single waist-up grim medieval bandit raider bust with scarred face, tattered dark scarf "
            "and rusty iron chainmail hauberk, gripping a notched iron battle axe, "
            "Battle Brothers 2D hand-drawn dark fantasy painterly game sprite style with crisp dark ink outlines, "
            "slightly angled right, centered, isolated on a solid pure white #FFFFFF background, "
            "no cast shadow, no frame, no border, no text."
        ),
    },
    {
        "filename": "enemy_orc.png",
        "remove_bg": True,
        "size": (256, 256),
        "prompt": (
            "Single waist-up massive green-skinned orc berserker bust with broad scarred shoulders, "
            "lower jaw tusks, crude iron shoulder plates and a brutal jagged iron cleaver, "
            "Battle Brothers 2D hand-drawn dark fantasy painterly game sprite style with crisp dark ink outlines, "
            "slightly angled right, centered, isolated on a solid pure white #FFFFFF background, "
            "no cast shadow, no frame, no border, no text."
        ),
    },
    {
        "filename": "enemy_skeleton.png",
        "remove_bg": True,
        "size": (256, 256),
        "prompt": (
            "Single waist-up ancient undead skeleton warrior bust wearing a dented corroded steel helmet "
            "and decaying mail shreds, holding a weathered iron-rimmed round shield and rusted sword, "
            "Battle Brothers 2D hand-drawn dark fantasy painterly game sprite style with crisp dark ink outlines, "
            "slightly angled right, centered, isolated on a solid pure white #FFFFFF background, "
            "no cast shadow, no frame, no border, no text."
        ),
    },
    {
        "filename": "enemy_beast.png",
        "remove_bg": True,
        "size": (256, 256),
        "prompt": (
            "Single waist-up fierce dark fantasy forest werewolf beast bust with matted dark fur, "
            "snarling muzzle, glowing amber eyes, bared bloodstained fangs and jagged claws, "
            "Battle Brothers 2D hand-drawn dark fantasy painterly game sprite style with crisp dark ink outlines, "
            "slightly angled right, centered, isolated on a solid pure white #FFFFFF background, "
            "no cast shadow, no frame, no border, no text."
        ),
    },
    {
        "filename": "prop_tree.png",
        "remove_bg": True,
        "size": (256, 256),
        "prompt": (
            "Single grim medieval dark pine tree prop with dense dark green needles, gnarled bark trunk, "
            "and subtle painterly shading, Battle Brothers 2D hand-drawn dark fantasy tactical map sprite style, "
            "isolated on a solid pure white #FFFFFF background, no ground patch, no border, no text."
        ),
    },
    {
        "filename": "prop_rock.png",
        "remove_bg": True,
        "size": (256, 256),
        "prompt": (
            "Single large mossy gray medieval battlefield boulder rock prop with cracks and dark moss patches, "
            "Battle Brothers 2D hand-drawn dark fantasy tactical map sprite style, "
            "isolated on a solid pure white #FFFFFF background, no border, no text."
        ),
    },
    {
        "filename": "ground_grass.png",
        "remove_bg": False,
        "size": (512, 512),
        "prompt": (
            "Seamless tileable top-down tactical RPG battlefield terrain texture of muted dark olive grass, "
            "trampled mud earth and dark forest moss, Battle Brothers 2D hand-drawn dark fantasy painterly style, "
            "even diffuse lighting, no shadows from objects, no hex grid lines, no characters, no border, no text."
        ),
    },
]


def resolve_api_key() -> str:
    key = (os.environ.get("GEMINI_API_KEY") or API_KEY or "").strip()
    if not key:
        raise RuntimeError(
            "Не знайдено API-ключ. Встановіть змінну середовища GEMINI_API_KEY або вкажіть API_KEY у скрипті."
        )
    return key


def generate_image_bytes(client: genai.Client, prompt: str, model_name: str) -> bytes:
    if model_name.startswith("imagen"):
        response = client.models.generate_images(
            model=model_name,
            prompt=prompt,
            config=types.GenerateImagesConfig(
                number_of_images=1,
                output_mime_type="image/png",
                aspect_ratio="1:1",
            ),
        )
        if not response.generated_images:
            raise RuntimeError(f"Модель {model_name} не повернула жодного зображення.")
        raw = response.generated_images[0].image.image_bytes
        if not raw:
            raise RuntimeError(f"Порожні байти зображення від моделі {model_name}.")
        return raw

    response = client.models.generate_content(
        model=model_name,
        contents=prompt,
        config=types.GenerateContentConfig(
            response_modalities=["IMAGE"],
        ),
    )
    candidates = getattr(response, "candidates", None) or []
    for cand in candidates:
        content = getattr(cand, "content", None)
        parts = getattr(content, "parts", None) or []
        for part in parts:
            inline = getattr(part, "inline_data", None)
            if inline and getattr(inline, "data", None):
                data = inline.data
                return base64.b64decode(data) if isinstance(data, str) else bytes(data)
    raise RuntimeError(f"Модель {model_name} не повернула inline_data із зображенням.")


def generate_with_fallback(client: genai.Client, prompt: str, preferred_model: str) -> bytes:
    try:
        return generate_image_bytes(client, prompt, preferred_model)
    except Exception as first_err:
        if preferred_model == FALLBACK_MODEL:
            raise
        print(
            f"  [Попередження] Модель {preferred_model} недоступна або повернула помилку ({first_err}). "
            f"Пробую резервну модель {FALLBACK_MODEL}..."
        )
        return generate_image_bytes(client, prompt, FALLBACK_MODEL)


def is_background_white(r: int, g: int, b: int) -> bool:
    return r >= 228 and g >= 228 and b >= 228 and (max(r, g, b) - min(r, g, b)) <= 32


def remove_white_background(img: Image.Image, target_size: tuple[int, int]) -> Image.Image:
    """Робить зовнішній білий фон прозорим через flood-fill від країв, зберігаючи внутрішні білі деталі."""
    rgba = img.convert("RGBA")
    w, h = rgba.size
    pixels = rgba.load()

    visited = bytearray(w * h)
    queue: deque[tuple[int, int]] = deque()

    def try_enqueue(x: int, y: int) -> None:
        idx = y * w + x
        if visited[idx]:
            return
        r, g, b, a = pixels[x, y]
        if a == 0 or is_background_white(r, g, b):
            visited[idx] = 1
            queue.append((x, y))

    for x in range(w):
        try_enqueue(x, 0)
        try_enqueue(x, h - 1)
    for y in range(h):
        try_enqueue(0, y)
        try_enqueue(w - 1, y)

    while queue:
        cx, cy = queue.popleft()
        r, g, b, _ = pixels[cx, cy]
        pixels[cx, cy] = (r, g, b, 0)
        if cx > 0:
            try_enqueue(cx - 1, cy)
        if cx + 1 < w:
            try_enqueue(cx + 1, cy)
        if cy > 0:
            try_enqueue(cx, cy - 1)
        if cy + 1 < h:
            try_enqueue(cx, cy + 1)

    # М'яке згладжування країв на 1 піксель, щоб прибрати світлий ореол навколо силуету.
    edge_updates: list[tuple[int, int, int]] = []
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            r, g, b, a = pixels[x, y]
            if a == 0:
                continue
            touches_bg = (
                pixels[x - 1, y][3] == 0
                or pixels[x + 1, y][3] == 0
                or pixels[x, y - 1][3] == 0
                or pixels[x, y + 1][3] == 0
            )
            if touches_bg and r >= 205 and g >= 205 and b >= 205 and (max(r, g, b) - min(r, g, b)) <= 36:
                lum = (r + g + b) / 3.0
                new_alpha = max(0, min(a, int((255.0 - lum) * 3.5)))
                edge_updates.append((x, y, new_alpha))

    for x, y, new_alpha in edge_updates:
        r, g, b, _ = pixels[x, y]
        pixels[x, y] = (r, g, b, new_alpha)

    bbox = rgba.getbbox()
    if bbox:
        rgba = rgba.crop(bbox)

    tw, th = target_size
    pad = max(8, int(min(tw, th) * 0.06))
    max_inner_w = tw - pad * 2
    max_inner_h = th - pad * 2
    src_w, src_h = rgba.size
    scale = min(max_inner_w / max(1, src_w), max_inner_h / max(1, src_h))
    new_w = max(1, int(round(src_w * scale)))
    new_h = max(1, int(round(src_h * scale)))
    resized = rgba.resize((new_w, new_h), Image.Resampling.LANCZOS)

    out = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
    paste_x = (tw - new_w) // 2
    paste_y = th - pad - new_h
    out.paste(resized, (paste_x, max(pad // 2, paste_y)), resized)
    return out


def process_and_save(raw_bytes: bytes, out_path: Path, remove_bg: bool, size: tuple[int, int]) -> None:
    with Image.open(io.BytesIO(raw_bytes)) as img:
        if remove_bg:
            final_img = remove_white_background(img, size)
        else:
            final_img = img.convert("RGB").resize(size, Image.Resampling.LANCZOS)
        final_img.save(out_path, format="PNG")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Генерація 2D-спрайтів у стилі Battle Brothers в assets/")
    parser.add_argument("--force", action="store_true", help="Перегенерувати навіть наявні файли.")
    parser.add_argument("--only", type=str, default="", help="Згенерувати лише один файл (наприклад, hero_knight).")
    parser.add_argument("--model", type=str, default=PRIMARY_MODEL, help="Основна модель генерації зображень.")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    ASSETS_DIR.mkdir(parents=True, exist_ok=True)

    try:
        api_key = resolve_api_key()
    except RuntimeError as err:
        print(f"[Помилка] {err}", file=sys.stderr)
        return 1

    client = genai.Client(api_key=api_key)
    specs = ASSET_SPECS
    if args.only:
        needle = args.only.strip().lower()
        specs = [
            s for s in ASSET_SPECS
            if s["filename"].lower() == needle or Path(s["filename"]).stem.lower() == needle
        ]
        if not specs:
            print(f"[Помилка] Невідомий спрайт: {args.only}", file=sys.stderr)
            return 1

    print(f"Починаю генерацію {len(specs)} артів у {ASSETS_DIR} (модель: {args.model})...")
    ok_count = 0
    skip_count = 0
    fail_count = 0

    for idx, spec in enumerate(specs, start=1):
        filename = spec["filename"]
        out_path = ASSETS_DIR / filename
        if out_path.exists() and not args.force:
            print(f"[{idx}/{len(specs)}] Пропущено {filename} (вже існує; --force для перезапису)")
            skip_count += 1
            continue

        print(f"[{idx}/{len(specs)}] Генерую {filename}...")
        try:
            raw = generate_with_fallback(client, spec["prompt"], args.model)
            process_and_save(raw, out_path, spec["remove_bg"], spec["size"])
            bg_note = "прозорий фон" if spec["remove_bg"] else "безшовна текстура"
            print(f"  [Готово] Збережено {out_path.name} ({spec['size'][0]}x{spec['size'][1]}, {bg_note})")
            ok_count += 1
        except Exception as err:
            print(f"  [Помилка] Не вдалося створити {filename}: {err}", file=sys.stderr)
            fail_count += 1

    print(f"\nПідсумок: згенеровано={ok_count}, пропущено={skip_count}, помилок={fail_count}.")
    return 0 if fail_count == 0 else 2


if __name__ == "__main__":
    raise SystemExit(main())

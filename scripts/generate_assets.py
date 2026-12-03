#!/usr/bin/env python3
"""Batch asset generator for DynastyRPG using Pollinations.ai (model=flux) + Pillow."""

from __future__ import annotations

import argparse
from collections import deque
from concurrent.futures import ThreadPoolExecutor, as_completed
import hashlib
import io
import os
from pathlib import Path
import subprocess
import sys
import time
from typing import Optional
import urllib.parse

import requests

ROOT_DIR = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT_DIR / "assets"
ENV_FILE = ROOT_DIR / ".env"
PS_FALLBACK = Path(
    r"C:\Users\Itami\.gemini\antigravity\brain\6dc92875-8188-48e6-936c-d0f81b5def31\scratch\process_transparent_png.ps1"
)

try:
    from dotenv import load_dotenv
except ImportError:
    load_dotenv = None

try:
    from PIL import Image
    HAS_PIL = True
except ImportError:
    Image = None
    HAS_PIL = False

POLLINATIONS_BASE = "https://image.pollinations.ai/prompt/"

SHARED_STYLE = (
    "2D hand-drawn dark fantasy game art, Battle Brothers style, gritty ink outlines, "
    "muted painterly colors, centered, isolated on pure flat white #FFFFFF background, no text, no frame."
)

# 46 remaining missing PNGs grouped in priority order
# Tuple: (filename, size_px, align, cutout_holes, ref_kind, prompt_body)
ASSET_SPECS = [
    # --- 10 Modular Paperdoll Layers (256px) ---
    ("armor_plate.png", 256, "bottom", True, "armor",
     "Standalone 2D dark fantasy heavy gothic knight steel plate cuirass and steel pauldrons torso armor piece ONLY, "
     "strictly front-facing waist-up chest/shoulders overlay matching human proportions, empty neck opening, NO human head, NO mannequin."),
    ("armor_robe.png", 256, "bottom", True, "armor",
     "Standalone 2D dark fantasy tattered dark crimson-and-black necromancer cultist mantle and shoulder robe torso piece ONLY, "
     "strictly front-facing waist-up overlay, empty neck opening, NO human head, NO mannequin."),
    ("helm_hood.png", 256, "center", True, "armor",
     "Standalone 2D dark fantasy weathered dark charcoal cloth medieval mercenary hood headpiece ONLY, "
     "strictly front-facing empty hood overlay, empty face opening, NO person or face inside."),
    ("wep_spear.png", 256, "center", True, "weapon",
     "Single 2D dark fantasy medieval ash wood spear with forged steel leaf-shaped spearhead, upright slightly tilted right, isolated weapon ONLY (no hand)."),
    ("wep_axe.png", 256, "center", True, "weapon",
     "Single 2D dark fantasy medieval bearded iron battle axe on dark riveted wooden haft, upright slightly tilted right, isolated weapon ONLY (no hand)."),
    ("wep_hammer.png", 256, "center", True, "weapon",
     "Single 2D dark fantasy medieval heavy steel warhammer with rear beak spike on wood haft, upright slightly tilted right, isolated weapon ONLY (no hand)."),
    ("wep_gun.png", 256, "center", True, "weapon",
     "Single 2D dark fantasy late-medieval iron handgonne / hand cannon with stout wooden tiller stock angled forward-right and faint glowing ember match, isolated weapon ONLY."),
    ("shield_wood.png", 256, "center", True, "weapon",
     "Single 2D dark fantasy round weathered oak Viking/militia wooden shield with iron boss and riveted rim, front-angled view, isolated shield ONLY (no arm)."),
    ("shield_kite.png", 256, "center", True, "weapon",
     "Single 2D dark fantasy pointed medieval knight kite/heater shield painted muted royal blue and antique gold with steel trim, front-angled view, isolated shield ONLY (no arm)."),
    ("shield_tower.png", 256, "center", True, "weapon",
     "Single 2D dark fantasy tall rectangular heavy medieval pavise/tower shield reinforced with dark iron straps and battle scars, front-angled view, isolated shield ONLY."),

    # --- 8 Supernatural Units & Locations (256px) ---
    ("enemy_vampire.png", 256, "bottom", False, "armor",
     "2D front-facing waist-up bust of an aristocratic pale gothic High Vampire Lord in ornate black steel armor and crimson-lined cloak, piercing red eyes, Battle Brothers proportions."),
    ("enemy_feral_vampire.png", 256, "bottom", False, "armor",
     "2D front-facing waist-up bust of a feral blood-crazed ghoul-vampire hunched forward with pale scarred flesh, bloodstained fangs and long claws."),
    ("enemy_thrall.png", 256, "bottom", False, "armor",
     "2D front-facing waist-up bust of a fanatic hooded crimson-eyed human blood thrall cultist in dark rags gripping a curved sacrificial dagger."),
    ("enemy_necromancer.png", 256, "bottom", False, "armor",
     "2D front-facing waist-up bust of a gaunt sinister dark fantasy necromancer in tattered dark robes clutching a gnarled skull staff with faint eerie green glow."),
    ("enemy_werewolf.png", 256, "bottom", False, None,
     "2D front-facing waist-up bust of a hulking monstrous dark fantasy werewolf beast with jagged dark grey fur, snarling fangs, glowing amber eyes and heavy claws."),
    ("enemy_witch.png", 256, "bottom", False, "armor",
     "2D front-facing waist-up bust of a creepy dark fantasy swamp hex-witch hag in tattered moss-stained cloak holding a crooked fetish bone staff."),
    ("loc_graveyard.png", 256, "center", True, None,
     "2D top-down isometric medieval map stamp icon of a cursed overgrown graveyard with crooked stone tombstones, broken iron gate and dead gnarled tree."),
    ("loc_crypt.png", 256, "center", True, None,
     "2D top-down isometric medieval map stamp icon of a gothic dark crimson stone vampire crypt entrance carved into jagged mountain rock with iron brazier."),

    # --- 5 Map Terrain & Locations (256px) ---
    ("map_forest.png", 256, "center", True, None,
     "2D top-down isometric medieval world map stamp cluster of dense dark pine and ancient oak trees, painterly dark fantasy cartography piece."),
    ("map_mountain.png", 256, "center", True, None,
     "2D top-down isometric medieval world map stamp cluster of jagged dark grey alpine mountain peaks with light snow caps."),
    ("loc_capital.png", 256, "center", True, None,
     "2D top-down isometric medieval world map stamp of a grand walled royal stone citadel city with high keep towers and golden banners."),
    ("loc_castle.png", 256, "center", True, None,
     "2D top-down isometric medieval world map stamp of a fortified feudal stone castle keep with crenellated curtain walls and gatehouse."),
    ("loc_village.png", 256, "center", True, None,
     "2D top-down isometric medieval world map stamp of a cluster of medieval thatched-roof timber cottages and a wooden windmill."),

    # --- 4 Map Pawns (256px) ---
    ("pawn_player.png", 256, "bottom", True, None,
     "2D tabletop-style miniature game pawn of an armored medieval knight captain standing on a small dark round wooden base holding a blue-and-gold pennant."),
    ("pawn_caravan.png", 256, "bottom", True, None,
     "2D tabletop-style miniature game pawn of a covered medieval wooden trade caravan wagon with pack horse on a small dark round base."),
    ("pawn_patrol.png", 256, "bottom", True, None,
     "2D tabletop-style miniature game pawn of a medieval house guard halberdier soldier on a small dark round wooden base."),
    ("pawn_enemy.png", 256, "bottom", True, None,
     "2D tabletop-style miniature game pawn of a menacing dark-armored raider champion with crimson skull banner on a small dark round base."),

    # --- 6 Item Icons (128px) ---
    ("item_sword.png", 128, "center", True, "weapon",
     "2D dark fantasy inventory icon of a forged steel medieval arming sword angled diagonally, crisp ink outlines, pure white background."),
    ("item_axe.png", 128, "center", True, "weapon",
     "2D dark fantasy inventory icon of a heavy bearded medieval battle axe angled diagonally, crisp ink outlines, pure white background."),
    ("item_bow.png", 128, "center", True, "weapon",
     "2D dark fantasy inventory icon of a dark yew medieval warbow and arrow angled diagonally, crisp ink outlines, pure white background."),
    ("item_shield.png", 128, "center", True, "weapon",
     "2D dark fantasy inventory icon of a scarred iron-rimmed medieval heater shield, pure white background."),
    ("item_helmet.png", 128, "center", True, "weapon",
     "2D dark fantasy inventory icon of a riveted steel medieval nasal kettle helmet, pure white background."),
    ("item_armor.png", 128, "center", True, "armor",
     "2D dark fantasy inventory icon of riveted medieval chainmail and leather brigandine chestplate, pure white background."),

    # --- 4 Skill Icons (128px) ---
    ("skill_slash.png", 128, "center", True, "weapon",
     "2D dark fantasy square-composition combat skill icon of a steel sword sweeping a bright silver-crimson slash arc, painterly ink style, pure white background."),
    ("skill_shieldwall.png", 128, "center", True, "weapon",
     "2D dark fantasy combat skill icon of two interlocking riveted oak-and-iron shields forming an unbreakable defensive wall, pure white background."),
    ("skill_aimed_shot.png", 128, "center", True, "weapon",
     "2D dark fantasy combat skill icon of a drawn steel crossbow bolt targeting a glowing crimson bullseye mark, pure white background."),
    ("skill_heavy.png", 128, "center", True, "weapon",
     "2D dark fantasy combat skill icon of a massive warhammer smashing sparks off steel armor plate, pure white background."),

    # --- 9 Perk Icons (128px) ---
    ("perk_colossus.png", 128, "center", True, "weapon",
     "2D dark fantasy circular medallion emblem RPG perk icon showing an armored giant heart of iron vitality in bronze and crimson tones, pure white background."),
    ("perk_dodge.png", 128, "center", True, "weapon",
     "2D dark fantasy circular medallion emblem RPG perk icon showing a swift hooded shadow figure sidestepping arrows, muted slate and gold, pure white background."),
    ("perk_berserk.png", 128, "center", True, "weapon",
     "2D dark fantasy circular medallion emblem RPG perk icon showing crossed blood-red battle axes over flames, pure white background."),
    ("perk_leader.png", 128, "center", True, "weapon",
     "2D dark fantasy circular medallion emblem RPG perk icon showing an ornate golden royal crown above a war banner, pure white background."),
    ("perk_student.png", 128, "center", True, "weapon",
     "2D dark fantasy circular medallion emblem RPG perk icon showing an ancient wax-sealed parchment scroll and quill, pure white background."),
    ("perk_shield.png", 128, "center", True, "weapon",
     "2D dark fantasy circular medallion emblem RPG perk icon showing an embossed steel kite shield deflecting spears, pure white background."),
    ("perk_archer.png", 128, "center", True, "weapon",
     "2D dark fantasy circular medallion emblem RPG perk icon showing an eagle eye and feathered war arrow, pure white background."),
    ("perk_armor.png", 128, "center", True, "armor",
     "2D dark fantasy circular medallion emblem RPG perk icon showing heavy forged steel knight pauldrons and anvil, pure white background."),
    ("perk_skull.png", 128, "center", True, "weapon",
     "2D dark fantasy circular medallion emblem RPG perk icon showing a terrifying horned iron war skull wreathed in dark mist, pure white background."),
]


def load_env_key(var_name: str = "HF_TOKEN") -> str:
    if load_dotenv and ENV_FILE.exists():
        load_dotenv(dotenv_path=ENV_FILE, override=False)
    elif ENV_FILE.exists():
        for raw_line in ENV_FILE.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))

    key = os.environ.get(var_name) or os.environ.get("HUGGINGFACE_HUB_TOKEN") or ""
    if not key:
        raise RuntimeError(f"Missing {var_name} in {ENV_FILE}")
    return key


def remove_white_background_pil(
    raw_bytes: bytes,
    size: int = 256,
    align: str = "center",
    cutout_holes: bool = True,
    tolerance: int = 32,
) -> bytes:
    img = Image.open(io.BytesIO(raw_bytes)).convert("RGBA")
    w, h = img.size
    px = bytearray(img.tobytes())
    total = w * h
    bg_mask = bytearray(total)
    visited = bytearray(total)
    min_lum = 255 - tolerance

    def is_bg(idx: int) -> bool:
        off = idx * 4
        r, g, b, a = px[off], px[off + 1], px[off + 2], px[off + 3]
        if a < 20:
            return True
        hi = max(r, g, b)
        lo = min(r, g, b)
        return lo >= min_lum and (hi - lo) <= 34

    q: deque[int] = deque()
    for x in range(w):
        for y in (0, h - 1):
            i = y * w + x
            if not visited[i] and is_bg(i):
                visited[i] = 1
                q.append(i)
    for y in range(1, h - 1):
        for x in (0, w - 1):
            i = y * w + x
            if not visited[i] and is_bg(i):
                visited[i] = 1
                q.append(i)

    while q:
        cur = q.popleft()
        bg_mask[cur] = 1
        px[cur * 4 + 3] = 0
        cx = cur % w
        cy = cur // w
        if cx > 0:
            nb = cur - 1
            if not visited[nb] and is_bg(nb):
                visited[nb] = 1
                q.append(nb)
        if cx + 1 < w:
            nb = cur + 1
            if not visited[nb] and is_bg(nb):
                visited[nb] = 1
                q.append(nb)
        if cy > 0:
            nb = cur - w
            if not visited[nb] and is_bg(nb):
                visited[nb] = 1
                q.append(nb)
        if cy + 1 < h:
            nb = cur + w
            if not visited[nb] and is_bg(nb):
                visited[nb] = 1
                q.append(nb)

    if cutout_holes:
        hole_lum = 240
        hole_vis = bytearray(total)
        for hy in range(1, h - 1):
            row_start = hy * w
            for hx in range(1, w - 1):
                h_idx = row_start + hx
                if visited[h_idx] or hole_vis[h_idx]:
                    continue
                off = h_idx * 4
                r, g, b = px[off], px[off + 1], px[off + 2]
                lo = min(r, g, b)
                hi = max(r, g, b)
                if lo < hole_lum or (hi - lo) > 16:
                    continue
                comp = [h_idx]
                hole_vis[h_idx] = 1
                head = 0
                while head < len(comp):
                    hc = comp[head]
                    head += 1
                    cx = hc % w
                    cy = hc // w
                    if cx > 0:
                        nb = hc - 1
                        if not visited[nb] and not hole_vis[nb]:
                            no = nb * 4
                            nl, nh = min(px[no], px[no + 1], px[no + 2]), max(px[no], px[no + 1], px[no + 2])
                            if nl >= hole_lum and (nh - nl) <= 16:
                                hole_vis[nb] = 1
                                comp.append(nb)
                    if cx + 1 < w:
                        nb = hc + 1
                        if not visited[nb] and not hole_vis[nb]:
                            no = nb * 4
                            nl, nh = min(px[no], px[no + 1], px[no + 2]), max(px[no], px[no + 1], px[no + 2])
                            if nl >= hole_lum and (nh - nl) <= 16:
                                hole_vis[nb] = 1
                                comp.append(nb)
                    if cy > 0:
                        nb = hc - w
                        if not visited[nb] and not hole_vis[nb]:
                            no = nb * 4
                            nl, nh = min(px[no], px[no + 1], px[no + 2]), max(px[no], px[no + 1], px[no + 2])
                            if nl >= hole_lum and (nh - nl) <= 16:
                                hole_vis[nb] = 1
                                comp.append(nb)
                    if cy + 1 < h:
                        nb = hc + w
                        if not visited[nb] and not hole_vis[nb]:
                            no = nb * 4
                            nl, nh = min(px[no], px[no + 1], px[no + 2]), max(px[no], px[no + 1], px[no + 2])
                            if nl >= hole_lum and (nh - nl) <= 16:
                                hole_vis[nb] = 1
                                comp.append(nb)
                if len(comp) >= 200:
                    for px_idx in comp:
                        bg_mask[px_idx] = 1
                        px[px_idx * 4 + 3] = 0

    # 1px soft alpha feather along edges touching removed background
    for y in range(1, h - 1):
        row = y * w
        for x in range(1, w - 1):
            idx = row + x
            if bg_mask[idx]:
                continue
            if not (bg_mask[idx - 1] or bg_mask[idx + 1] or bg_mask[idx - w] or bg_mask[idx + w]):
                continue
            off = idx * 4
            r, g, b = px[off], px[off + 1], px[off + 2]
            lo = min(r, g, b)
            hi = max(r, g, b)
            if lo >= 195 and (hi - lo) <= 34:
                fade = max(0, min(255, (255 - lo) * 4))
                if fade < px[off + 3]:
                    px[off + 3] = fade

    cleaned = Image.frombytes("RGBA", (w, h), bytes(px))
    bbox = cleaned.getbbox()
    if bbox:
        cleaned = cleaned.crop(bbox)

    cw, ch = cleaned.size
    pad = max(4, round(size * 0.05))
    avail = size - pad * 2
    scale = min(avail / max(1, cw), avail / max(1, ch))
    dw = max(1, round(cw * scale))
    dh = max(1, round(ch * scale))
    resized = cleaned.resize((dw, dh), Image.Resampling.LANCZOS)

    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    dx = round((size - dw) / 2)
    dy = (size - pad - dh) if align == "bottom" else round((size - dh) / 2)
    canvas.paste(resized, (dx, dy), resized)

    out_buf = io.BytesIO()
    canvas.save(out_buf, format="PNG")
    return out_buf.getvalue()


def save_transparent_png(raw_bytes: bytes, out_path: Path, size: int, align: str, cutout_holes: bool) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    if HAS_PIL:
        png_bytes = remove_white_background_pil(raw_bytes, size=size, align=align, cutout_holes=cutout_holes)
        out_path.write_bytes(png_bytes)
        return

    tmp_in = out_path.with_suffix(".raw.png")
    tmp_in.write_bytes(raw_bytes)
    try:
        cmd = [
            "powershell", "-NoProfile", "-ExecutionPolicy", "Bypass",
            "-File", str(PS_FALLBACK),
            "-InputPath", str(tmp_in),
            "-OutputPath", str(out_path),
            "-Size", str(size),
            "-Align", align,
        ]
        if cutout_holes:
            cmd.append("-CutoutHoles")
        subprocess.run(cmd, check=True)
    finally:
        if tmp_in.exists():
            tmp_in.unlink()


def request_pollinations_image(prompt: str, seed: int) -> tuple[Optional[bytes], int, str]:
    clean_prompt = " ".join(prompt.split())
    if len(clean_prompt) > 380:
        clean_prompt = clean_prompt[:380].rsplit(" ", 1)[0]
    encoded = urllib.parse.quote(clean_prompt, safe="")
    url = f"{POLLINATIONS_BASE}{encoded}?width=512&height=512&nologo=true&model=flux&seed={seed}"
    headers = {"User-Agent": "Mozilla/5.0 DynastyRPG/1.0"}

    resp = requests.get(url, headers=headers, timeout=90)
    ctype = (resp.headers.get("content-type") or "").lower()
    if resp.status_code == 200 and ctype.startswith("image/") and len(resp.content) >= 3000:
        return resp.content, 200, ""
    return None, resp.status_code, (resp.text[:240] if not ctype.startswith("image/") else f"small/invalid payload ({len(resp.content)} B)")


def generate_one(spec: tuple, max_retries: int = 4) -> tuple[str, bool, str]:
    fname, size_px, align, cutout_holes, _ref_kind, body = spec
    out_path = ASSETS_DIR / fname
    full_prompt = f"{body} {SHARED_STYLE}"
    base_seed = int(hashlib.sha256(fname.encode("utf-8")).hexdigest()[:8], 16) % 100000

    last_err = ""
    for attempt in range(max_retries):
        try:
            raw_bytes, status, err = request_pollinations_image(full_prompt, seed=base_seed + attempt)
            if raw_bytes:
                save_transparent_png(raw_bytes, out_path, size=size_px, align=align, cutout_holes=cutout_holes)
                return fname, True, f"saved ({out_path.stat().st_size} B)"

            last_err = f"HTTP {status}: {err}"
            if attempt + 1 < max_retries:
                wait_s = min(30.0, 10.0 * (attempt + 1))
                time.sleep(wait_s)
        except Exception as exc:
            last_err = str(exc)
            if attempt + 1 < max_retries:
                wait_s = min(30.0, 10.0 * (attempt + 1))
                time.sleep(wait_s)

    return fname, False, last_err


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate DynastyRPG 2D dark fantasy PNG assets via Pollinations.ai FLUX.")
    parser.add_argument("--force", action="store_true", help="Regenerate files even if they already exist.")
    parser.add_argument("--only", nargs="*", help="Only generate specified filenames.")
    parser.add_argument("--workers", type=int, default=1, help="Parallel generation workers (default: 1).")
    parser.add_argument("--delay", type=float, default=3.0, help="Seconds to wait between requests (default: 3.0).")
    args = parser.parse_args()

    # Load .env silently if present (not required by Pollinations.ai)
    try:
        load_env_key("HF_TOKEN")
    except Exception:
        pass

    todo = []
    for spec in ASSET_SPECS:
        fname = spec[0]
        if args.only and fname not in args.only and fname.replace(".png", "") not in args.only:
            continue
        if not args.force and (ASSETS_DIR / fname).exists():
            continue
        todo.append(spec)

    if not todo:
        print("All requested assets already exist in b:\\DynastyRPG\\assets\\.")
        return 0

    print(f"Found {len(todo)} missing assets to generate via Pollinations.ai (model=flux, workers={args.workers}, delay={args.delay}s, PIL={'yes' if HAS_PIL else 'no'}).")

    succeeded = []
    failed = []
    workers = max(1, min(args.workers, 4))
    if workers == 1:
        for idx, spec in enumerate(todo):
            if idx > 0 and args.delay > 0:
                time.sleep(args.delay)
            fname, ok, info = generate_one(spec)
            if ok:
                succeeded.append(fname)
                print(f"[OK {len(succeeded)}/{len(todo)}] {fname} -> {info}", flush=True)
            else:
                failed.append((fname, info))
                print(f"[FAIL] {fname} -> {info}", flush=True)
    else:
        with ThreadPoolExecutor(max_workers=workers) as pool:
            futures = {}
            for idx, spec in enumerate(todo):
                if idx > 0 and args.delay > 0:
                    time.sleep(args.delay)
                fut = pool.submit(generate_one, spec)
                futures[fut] = spec[0]

            for fut in as_completed(futures):
                fname, ok, info = fut.result()
                if ok:
                    succeeded.append(fname)
                    print(f"[OK {len(succeeded)}/{len(todo)}] {fname} -> {info}", flush=True)
                else:
                    failed.append((fname, info))
                    print(f"[FAIL] {fname} -> {info}", flush=True)

    print("\n=== SUMMARY ===")
    print(f"Generated: {len(succeeded)} / {len(todo)}")
    if failed:
        print(f"Failed ({len(failed)}):")
        for fn, err in failed:
            print(f"  - {fn}: {err[:180]}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())

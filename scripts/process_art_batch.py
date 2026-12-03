#!/usr/bin/env python3
"""Reusable transparent PNG batch processor and assets.js registry auditor."""

from __future__ import annotations

import argparse
from collections import deque
import io
import json
from pathlib import Path
import subprocess
import sys

try:
    from PIL import Image
    HAS_PIL = True
except ImportError:
    Image = None
    HAS_PIL = False

ROOT_DIR = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT_DIR / "assets"
PS_FALLBACK = Path(
    r"C:\Users\Itami\.gemini\antigravity\brain\6dc92875-8188-48e6-936c-d0f81b5def31\scratch\process_transparent_png.ps1"
)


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
                    for nb in (
                        (hc - 1) if cx > 0 else -1,
                        (hc + 1) if cx + 1 < w else -1,
                        (hc - w) if cy > 0 else -1,
                        (hc + w) if cy + 1 < h else -1,
                    ):
                        if nb >= 0 and not visited[nb] and not hole_vis[nb]:
                            no = nb * 4
                            nl = min(px[no], px[no + 1], px[no + 2])
                            nh = max(px[no], px[no + 1], px[no + 2])
                            if nl >= hole_lum and (nh - nl) <= 16:
                                hole_vis[nb] = 1
                                comp.append(nb)
                if len(comp) >= 200:
                    for px_idx in comp:
                        bg_mask[px_idx] = 1
                        px[px_idx * 4 + 3] = 0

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


def process_one(src_path: Path, target_name: str, size: int, align: str, cutout_holes: bool) -> Path:
    if not src_path.exists():
        raise FileNotFoundError(f"Source image not found: {src_path}")
    out_path = ASSETS_DIR / target_name
    out_path.parent.mkdir(parents=True, exist_ok=True)
    raw_bytes = src_path.read_bytes()
    if HAS_PIL:
        png_bytes = remove_white_background_pil(raw_bytes, size=size, align=align, cutout_holes=cutout_holes)
        out_path.write_bytes(png_bytes)
        return out_path

    tmp_in = out_path.with_suffix(".raw.png")
    tmp_in.write_bytes(raw_bytes)
    try:
        subprocess.run(
            [
                "powershell", "-NoProfile", "-ExecutionPolicy", "Bypass",
                "-File", str(PS_FALLBACK),
                "-InputPath", str(tmp_in),
                "-OutputPath", str(out_path),
                "-Size", str(size),
                "-Align", align,
                "-CutoutHoles", "1" if cutout_holes else "0",
            ],
            check=True,
        )
    finally:
        tmp_in.unlink(missing_ok=True)
    return out_path


def run_audit() -> int:
    js_script = (
        "const fs=require('fs'),vm=require('vm'),path=require('path');"
        "const ctx={window:{DG:{}},DG:{},Math,console}; ctx.window.DG=ctx.DG;"
        "vm.createContext(ctx);"
        "vm.runInContext(fs.readFileSync('js/assets.js','utf8'),ctx);"
        "const a=ctx.DG.Assets;"
        "const cats=['PATHS','LAYER_PATHS','EXTRA_PATHS','CLASS_ART_SLOTS','ENEMY_ART_SLOTS','BASE_ART_SLOTS','ITEM_ART_SLOTS','SKILL_ART_SLOTS','PERK_ART_SLOTS'];"
        "const res={categories:{},uniquePaths:{}};"
        "for(const c of cats){"
        "  const m=a[c]||{}; const vals=Object.values(m); const uniq=[...new Set(vals)];"
        "  const have=uniq.filter(p=>fs.existsSync(p)); const miss=uniq.filter(p=>!fs.existsSync(p));"
        "  res.categories[c]={total:uniq.length,ready:have.length,missing:miss.length};"
        "  uniq.forEach(p=>{res.uniquePaths[p]=fs.existsSync(p);});"
        "}"
        "console.log(JSON.stringify(res));"
    )
    proc = subprocess.run(
        ["node", "-e", js_script],
        cwd=str(ROOT_DIR),
        capture_output=True,
        text=True,
        check=True,
    )
    data = json.loads(proc.stdout.strip())
    cats = data["categories"]
    uniq = data["uniquePaths"]
    total_u = len(uniq)
    ready_u = sum(1 for v in uniq.values() if v)
    print(f"Unique registered PNG slots: {ready_u} / {total_u} ready ({total_u - ready_u} missing)")
    for name, st in cats.items():
        print(f"  {name:18s}: {st['ready']:3d} / {st['total']:3d} ready ({st['missing']} missing)")
    return 0


def parse_spec(spec: str) -> tuple[Path, str, int, str, bool]:
    if "=" not in spec:
        raise ValueError(f"Expected src=target[:size[:align[:holes]]], got: {spec}")
    src_str, rhs = spec.split("=", 1)
    parts = rhs.split(":")
    target = parts[0].strip()
    size = int(parts[1]) if len(parts) > 1 and parts[1] else 256
    align = parts[2].strip() if len(parts) > 2 and parts[2] else "center"
    holes_raw = parts[3].strip().lower() if len(parts) > 3 and parts[3] else "1"
    cutout_holes = holes_raw not in ("0", "false", "no")
    return Path(src_str.strip()), target, size, align, cutout_holes


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Process art PNGs with transparent background.")
    parser.add_argument("specs", nargs="*", help="Pairs: src_path=target.png[:size[:align[:holes]]]")
    parser.add_argument("--manifest", type=Path, help="JSON file with list of {src, target, size, align, holes}")
    parser.add_argument("--audit", action="store_true", help="Audit registered PNG slots in js/assets.js")
    args = parser.parse_args(argv)

    if args.manifest:
        entries = json.loads(args.manifest.read_text(encoding="utf-8"))
        for e in entries:
            out = process_one(
                Path(e["src"]),
                e["target"],
                int(e.get("size", 256)),
                str(e.get("align", "center")),
                bool(e.get("holes", True)),
            )
            print(f"SAVED: {out} ({out.stat().st_size} bytes)")

    for spec in args.specs:
        src, target, size, align, holes = parse_spec(spec)
        out = process_one(src, target, size, align, holes)
        print(f"SAVED: {out} ({out.stat().st_size} bytes)")

    if args.audit or (not args.manifest and not args.specs):
        return run_audit()
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))

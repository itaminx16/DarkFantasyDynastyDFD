#!/usr/bin/env node
'use strict';

/**
 * Генератор 2D-артів у стилі Battle Brothers на чистому Node.js (fetch -> Gemini / Imagen API).
 * Автоматично вирізає білий фон (крім ground_grass.png) та зберігає готові PNG у папку assets/.
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const os = require('os');
const { execFileSync } = require('child_process');

// API-ключ можна передати через змінну середовища GEMINI_API_KEY або залишити тут.
const API_KEY = 'AQ.Ab8RN6LBWPcHhxfNFpXjwacbX_yD6JOedaTTcbYOwgmZ7LNxkQ';
const ASSETS_DIR = path.join(__dirname, 'assets');

const ASSET_SPECS = [
  {
    filename: 'hero_militia.png',
    removeBg: true,
    size: 256,
    prompt:
      'Single waist-up medieval militia fighter bust in worn leather gambeson jacket, ' +
      'holding an iron-tipped spear in right hand and battered round wooden shield in left hand, ' +
      'Battle Brothers 2D hand-drawn dark fantasy painterly game sprite style with crisp dark ink outlines, ' +
      'gritty grimdark colors, slightly angled right, centered, isolated on a solid pure white #FFFFFF background, ' +
      'no cast shadow, no frame, no border, no text.'
  },
  {
    filename: 'hero_knight.png',
    removeBg: true,
    size: 256,
    prompt:
      'Single waist-up medieval armored knight bust in weathered steel plate armor with pauldrons ' +
      'and a closed steel great helm, holding a heavy two-handed greatsword over shoulder, ' +
      'Battle Brothers 2D hand-drawn dark fantasy painterly game sprite style with crisp dark ink outlines, ' +
      'slightly angled right, centered, isolated on a solid pure white #FFFFFF background, ' +
      'no cast shadow, no frame, no border, no text.'
  },
  {
    filename: 'hero_archer.png',
    removeBg: true,
    size: 256,
    prompt:
      'Single waist-up medieval hooded archer bust wearing a dark weathered cloth hood, ' +
      'layered leather chestpiece and quiver strap, holding a drawn wooden war bow and arrow, ' +
      'Battle Brothers 2D hand-drawn dark fantasy painterly game sprite style with crisp dark ink outlines, ' +
      'slightly angled right, centered, isolated on a solid pure white #FFFFFF background, ' +
      'no cast shadow, no frame, no border, no text.'
  },
  {
    filename: 'enemy_bandit.png',
    removeBg: true,
    size: 256,
    prompt:
      'Single waist-up grim medieval bandit raider bust with scarred face, tattered dark scarf ' +
      'and rusty iron chainmail hauberk, gripping a notched iron battle axe, ' +
      'Battle Brothers 2D hand-drawn dark fantasy painterly game sprite style with crisp dark ink outlines, ' +
      'slightly angled right, centered, isolated on a solid pure white #FFFFFF background, ' +
      'no cast shadow, no frame, no border, no text.'
  },
  {
    filename: 'enemy_orc.png',
    removeBg: true,
    size: 256,
    prompt:
      'Single waist-up massive green-skinned orc berserker bust with broad scarred shoulders, ' +
      'lower jaw tusks, crude iron shoulder plates and a brutal jagged iron cleaver, ' +
      'Battle Brothers 2D hand-drawn dark fantasy painterly game sprite style with crisp dark ink outlines, ' +
      'slightly angled right, centered, isolated on a solid pure white #FFFFFF background, ' +
      'no cast shadow, no frame, no border, no text.'
  },
  {
    filename: 'enemy_skeleton.png',
    removeBg: true,
    size: 256,
    prompt:
      'Single waist-up ancient undead skeleton warrior bust wearing a dented corroded steel helmet ' +
      'and decaying mail shreds, holding a weathered iron-rimmed round shield and rusted sword, ' +
      'Battle Brothers 2D hand-drawn dark fantasy painterly game sprite style with crisp dark ink outlines, ' +
      'slightly angled right, centered, isolated on a solid pure white #FFFFFF background, ' +
      'no cast shadow, no frame, no border, no text.'
  },
  {
    filename: 'enemy_beast.png',
    removeBg: true,
    size: 256,
    prompt:
      'Single waist-up fierce dark fantasy forest werewolf beast bust with matted dark fur, ' +
      'snarling muzzle, glowing amber eyes, bared bloodstained fangs and jagged claws, ' +
      'Battle Brothers 2D hand-drawn dark fantasy painterly game sprite style with crisp dark ink outlines, ' +
      'slightly angled right, centered, isolated on a solid pure white #FFFFFF background, ' +
      'no cast shadow, no frame, no border, no text.'
  },
  {
    filename: 'prop_tree.png',
    removeBg: true,
    size: 256,
    prompt:
      'Single grim medieval dark pine tree prop with dense dark green needles, gnarled bark trunk, ' +
      'and subtle painterly shading, Battle Brothers 2D hand-drawn dark fantasy tactical map sprite style, ' +
      'isolated on a solid pure white #FFFFFF background, no ground patch, no border, no text.'
  },
  {
    filename: 'prop_rock.png',
    removeBg: true,
    size: 256,
    prompt:
      'Single large mossy gray medieval battlefield boulder rock prop with cracks and dark moss patches, ' +
      'Battle Brothers 2D hand-drawn dark fantasy tactical map sprite style, ' +
      'isolated on a solid pure white #FFFFFF background, no border, no text.'
  },
  {
    filename: 'ground_grass.png',
    removeBg: false,
    size: 512,
    prompt:
      'Seamless tileable top-down tactical RPG battlefield terrain texture of muted dark olive grass, ' +
      'trampled mud earth and dark forest moss, Battle Brothers 2D hand-drawn dark fantasy painterly style, ' +
      'even diffuse lighting, no shadows from objects, no hex grid lines, no characters, no border, no text.'
  },
  {
    filename: 'map_grass.png',
    removeBg: false,
    size: 512,
    prompt:
      'Seamless tileable full-bleed top-down dark fantasy medieval grassland and rolling plains world-map terrain texture, ' +
      'muted dark olive-green grass, earthy paths and moss, Battle Brothers 2D hand-drawn painterly style, ' +
      'flat even lighting, no white background, no grid, no border, no text.'
  },
  {
    filename: 'map_forest.png',
    removeBg: true,
    size: 256,
    prompt:
      'Cluster of grim dark medieval pine and fir forest trees for a 2D world map, crisp dark ink outlines, ' +
      'Battle Brothers 2D hand-drawn dark fantasy painterly style, isolated on a pure solid #FFFFFF white background, no border, no text.'
  },
  {
    filename: 'map_mountain.png',
    removeBg: true,
    size: 256,
    prompt:
      'Jagged dark medieval rocky mountain peaks with snow-dusted ridges for a 2D world map, crisp dark ink outlines, ' +
      'Battle Brothers 2D hand-drawn dark fantasy painterly style, isolated on a pure solid #FFFFFF white background, no border, no text.'
  },
  {
    filename: 'loc_capital.png',
    removeBg: true,
    size: 256,
    prompt:
      'Grand medieval stone capital city citadel with fortified curtain walls, high gothic towers and central keep, ' +
      'Battle Brothers 2D hand-drawn dark fantasy world-map miniature style, crisp dark ink outlines, ' +
      'isolated on a pure solid #FFFFFF white background, no cast shadow, no border, no text.'
  },
  {
    filename: 'loc_castle.png',
    removeBg: true,
    size: 256,
    prompt:
      'Fortified medieval barons stone castle keep with square crenellated tower and wooden gate, ' +
      'Battle Brothers 2D hand-drawn dark fantasy world-map miniature style, crisp dark ink outlines, ' +
      'isolated on a pure solid #FFFFFF white background, no cast shadow, no border, no text.'
  },
  {
    filename: 'loc_village.png',
    removeBg: true,
    size: 256,
    prompt:
      'Small medieval village cluster of timber cottages with thatched roofs and wooden fence, ' +
      'Battle Brothers 2D hand-drawn dark fantasy world-map miniature style, crisp dark ink outlines, ' +
      'isolated on a pure solid #FFFFFF white background, no cast shadow, no border, no text.'
  },
  {
    filename: 'loc_lair.png',
    removeBg: true,
    size: 256,
    prompt:
      'Grim dark fantasy bandit fort and monster lair with spiked wooden palisade, dark cave entrance, skulls and ragged tent, ' +
      'Battle Brothers 2D hand-drawn dark fantasy world-map miniature style, crisp dark ink outlines, ' +
      'isolated on a pure solid #FFFFFF white background, no cast shadow, no border, no text.'
  },
  {
    filename: 'pawn_player.png',
    removeBg: true,
    size: 256,
    prompt:
      'Medieval armored warband banner-bearer knight riding an armored warhorse holding a tall fluttering battle banner, ' +
      'Battle Brothers 2D hand-drawn dark fantasy world-map pawn style, crisp dark ink outlines, ' +
      'isolated on a pure solid #FFFFFF white background, no cast shadow, no border, no text.'
  },
  {
    filename: 'pawn_caravan.png',
    removeBg: true,
    size: 256,
    prompt:
      'Medieval covered wooden trade caravan wagon with cloth canopy pulled by a draft horse, ' +
      'Battle Brothers 2D hand-drawn dark fantasy world-map pawn style, crisp dark ink outlines, ' +
      'isolated on a pure solid #FFFFFF white background, no cast shadow, no border, no text.'
  },
  {
    filename: 'pawn_patrol.png',
    removeBg: true,
    size: 256,
    prompt:
      'Mounted medieval noble house guard patrolman in steel kettle helm and shield carrying a spear lance, ' +
      'Battle Brothers 2D hand-drawn dark fantasy world-map pawn style, crisp dark ink outlines, ' +
      'isolated on a pure solid #FFFFFF white background, no cast shadow, no border, no text.'
  },
  {
    filename: 'pawn_enemy.png',
    removeBg: true,
    size: 256,
    prompt:
      'Menacing medieval bandit and orc marauder warband raider holding a jagged iron axe and tattered skull war-standard, ' +
      'Battle Brothers 2D hand-drawn dark fantasy world-map pawn style, crisp dark ink outlines, ' +
      'isolated on a pure solid #FFFFFF white background, no cast shadow, no border, no text.'
  },
  {
    filename: 'item_sword.png',
    removeBg: true,
    size: 128,
    prompt:
      'Medieval steel arming sword with weathered iron crossguard and leather-wrapped grip angled diagonally, ' +
      'Battle Brothers 2D hand-drawn dark fantasy inventory icon style, crisp dark ink outlines, ' +
      'isolated on a pure solid #FFFFFF white background, no frame, no border, no text.'
  },
  {
    filename: 'item_axe.png',
    removeBg: true,
    size: 128,
    prompt:
      'Grim bearded medieval iron battle axe with wooden haft and notches angled diagonally, ' +
      'Battle Brothers 2D hand-drawn dark fantasy inventory icon style, crisp dark ink outlines, ' +
      'isolated on a pure solid #FFFFFF white background, no frame, no border, no text.'
  },
  {
    filename: 'item_bow.png',
    removeBg: true,
    size: 128,
    prompt:
      'Curved medieval wooden war bow strung with a feathered steel-tipped arrow, ' +
      'Battle Brothers 2D hand-drawn dark fantasy inventory icon style, crisp dark ink outlines, ' +
      'isolated on a pure solid #FFFFFF white background, no frame, no border, no text.'
  },
  {
    filename: 'item_shield.png',
    removeBg: true,
    size: 128,
    prompt:
      'Battered medieval iron-rimmed wooden kite shield with scratches and brass studs, ' +
      'Battle Brothers 2D hand-drawn dark fantasy inventory icon style, crisp dark ink outlines, ' +
      'isolated on a pure solid #FFFFFF white background, no frame, no border, no text.'
  },
  {
    filename: 'item_helmet.png',
    removeBg: true,
    size: 128,
    prompt:
      'Weathered medieval steel great helm with visor slit and battle dents, ' +
      'Battle Brothers 2D hand-drawn dark fantasy inventory icon style, crisp dark ink outlines, ' +
      'isolated on a pure solid #FFFFFF white background, no frame, no border, no text.'
  },
  {
    filename: 'item_armor.png',
    removeBg: true,
    size: 128,
    prompt:
      'Medieval steel plate breastplate cuirass layered over worn chainmail and leather belts, ' +
      'Battle Brothers 2D hand-drawn dark fantasy inventory icon style, crisp dark ink outlines, ' +
      'isolated on a pure solid #FFFFFF white background, no frame, no border, no text.'
  },
  {
    filename: 'skill_slash.png',
    removeBg: false,
    size: 128,
    prompt:
      'Sweeping steel sword slash arc cutting through dark air with bright metallic sparks, moody dark charcoal background, ' +
      'Battle Brothers 2D hand-drawn dark fantasy RPG combat skill icon, full-bleed square artwork, no white background, no border, no text.'
  },
  {
    filename: 'skill_shieldwall.png',
    removeBg: false,
    size: 128,
    prompt:
      'Row of interlocked scarred iron medieval shields braced defensively deflecting weapon sparks, moody dark steel-blue background, ' +
      'Battle Brothers 2D hand-drawn dark fantasy RPG combat skill icon, full-bleed square artwork, no white background, no border, no text.'
  },
  {
    filename: 'skill_aimed_shot.png',
    removeBg: false,
    size: 128,
    prompt:
      'Sharp steel-tipped war arrow lined up on a drawn bowstring with golden focus glint, moody dark forest-green background, ' +
      'Battle Brothers 2D hand-drawn dark fantasy RPG combat skill icon, full-bleed square artwork, no white background, no border, no text.'
  },
  {
    filename: 'skill_heavy.png',
    removeBg: false,
    size: 128,
    prompt:
      'Brutal overhead heavy cleaving blade strike glowing fiery crimson smashing steel, moody dark crimson-black background, ' +
      'Battle Brothers 2D hand-drawn dark fantasy RPG combat skill icon, full-bleed square artwork, no white background, no border, no text.'
  },
  {
    filename: 'perk_colossus.png',
    removeBg: false,
    size: 128,
    prompt:
      'Towering iron-armored warrior torso and glowing crimson heart symbolizing immense vitality, centered emblem for circular medallion, ' +
      'moody dark background, Battle Brothers 2D hand-drawn dark fantasy RPG perk icon, no white background, no border, no text.'
  },
  {
    filename: 'perk_dodge.png',
    removeBg: false,
    size: 128,
    prompt:
      'Agile hooded rogue silhouette swiftly sidestepping a slashing steel blade with silver motion streaks, centered emblem for circular medallion, ' +
      'dark midnight background, Battle Brothers 2D hand-drawn dark fantasy RPG perk icon, no white background, no border, no text.'
  },
  {
    filename: 'perk_berserk.png',
    removeBg: false,
    size: 128,
    prompt:
      'Snarling blood-spattered medieval warrior helmet and skull wreathed in crimson battle fury flames, centered emblem for circular medallion, ' +
      'dark crimson-black background, Battle Brothers 2D hand-drawn dark fantasy RPG perk icon, no white background, no border, no text.'
  },
  {
    filename: 'perk_leader.png',
    removeBg: false,
    size: 128,
    prompt:
      'Tarnished golden medieval war crown above crossed steel swords and royal banner, centered emblem for circular medallion, ' +
      'dark amber-black background, Battle Brothers 2D hand-drawn dark fantasy RPG perk icon, no white background, no border, no text.'
  },
  {
    filename: 'perk_student.png',
    removeBg: false,
    size: 128,
    prompt:
      'Rolled illuminated medieval parchment scroll, goose quill and warm flickering candle flame, centered emblem for circular medallion, ' +
      'dark bronze-brown background, Battle Brothers 2D hand-drawn dark fantasy RPG perk icon, no white background, no border, no text.'
  },
  {
    filename: 'perk_shield.png',
    removeBg: false,
    size: 128,
    prompt:
      'Heavy steel knights tower shield emblazoned with a bronze cross taking a blow, centered emblem for circular medallion, ' +
      'dark slate-blue background, Battle Brothers 2D hand-drawn dark fantasy RPG perk icon, no white background, no border, no text.'
  },
  {
    filename: 'perk_archer.png',
    removeBg: false,
    size: 128,
    prompt:
      'Sharp predator eye above a feathered war arrow tip and bowstring, centered emblem for circular medallion, ' +
      'dark olive-charcoal background, Battle Brothers 2D hand-drawn dark fantasy RPG perk icon, no white background, no border, no text.'
  },
  {
    filename: 'perk_armor.png',
    removeBg: false,
    size: 128,
    prompt:
      'Heavy forged steel breastplate and hammer sparks over a blacksmith anvil, centered emblem for circular medallion, ' +
      'dark charcoal-orange background, Battle Brothers 2D hand-drawn dark fantasy RPG perk icon, no white background, no border, no text.'
  },
  {
    filename: 'perk_skull.png',
    removeBg: false,
    size: 128,
    prompt:
      'Terrifying cracked medieval iron skull wreathed in eerie pale-green dread mist, centered emblem for circular medallion, ' +
      'dark charcoal-violet background, Battle Brothers 2D hand-drawn dark fantasy RPG perk icon, no white background, no border, no text.'
  }
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function resolveApiKey() {
  const key = String(process.env.GEMINI_API_KEY || API_KEY || '').trim();
  if (!key) {
    throw new Error('Не знайдено API-ключ. Встановіть GEMINI_API_KEY або вкажіть API_KEY у generate_assets.js.');
  }
  return key;
}

function parseCliArgs(argv) {
  const opts = { force: false, only: '', model: '', processTarget: '', processSrc: '' };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--force') opts.force = true;
    else if (arg === '--only' && argv[i + 1]) opts.only = String(argv[++i]);
    else if (arg === '--model' && argv[i + 1]) opts.model = String(argv[++i]);
    else if (arg === '--process' && argv[i + 1] && argv[i + 2]) {
      opts.processTarget = String(argv[++i]);
      opts.processSrc = String(argv[++i]);
    }
  }
  return opts;
}

async function callGenerateContent(baseUrl, model, apiKey, prompt) {
  const url = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ['IMAGE', 'TEXT'] }
    })
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} (${model}): ${text.slice(0, 260)}`);
  }
  const data = JSON.parse(text);
  const candidates = data.candidates || [];
  for (const cand of candidates) {
    const parts = (cand.content && cand.content.parts) || [];
    for (const part of parts) {
      const inline = part.inlineData || part.inline_data;
      if (inline && inline.data) {
        return Buffer.from(inline.data, 'base64');
      }
    }
  }
  throw new Error(`Модель ${model} не повернула inlineData із зображенням.`);
}

async function callImagenPredict(baseUrl, model, apiKey, prompt) {
  const url = `${baseUrl}/models/${encodeURIComponent(model)}:predict?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      instances: [{ prompt }],
      parameters: {
        sampleCount: 1,
        aspectRatio: '1:1',
        outputOptions: { mimeType: 'image/png' }
      }
    })
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} (${model}): ${text.slice(0, 260)}`);
  }
  const data = JSON.parse(text);
  const preds = data.predictions || [];
  for (const p of preds) {
    const b64 = p.bytesBase64Encoded || p.imageBytes;
    if (b64) return Buffer.from(b64, 'base64');
  }
  throw new Error(`Модель ${model} не повернула bytesBase64Encoded.`);
}

function buildEndpointCandidates(apiKey, customModel) {
  const vertexBase = 'https://aiplatform.googleapis.com/v1/publishers/google';
  const studioBase = 'https://generativelanguage.googleapis.com/v1beta';

  if (customModel) {
    const isImagen = customModel.toLowerCase().includes('imagen');
    const mode = isImagen ? 'predict' : 'generateContent';
    return apiKey.startsWith('AQ.')
      ? [
          { baseUrl: vertexBase, model: customModel, mode, label: `Vertex ${customModel}` },
          { baseUrl: studioBase, model: customModel, mode, label: `AIStudio ${customModel}` }
        ]
      : [
          { baseUrl: studioBase, model: customModel, mode, label: `AIStudio ${customModel}` },
          { baseUrl: vertexBase, model: customModel, mode, label: `Vertex ${customModel}` }
        ];
  }

  if (apiKey.startsWith('AQ.')) {
    return [
      { baseUrl: vertexBase, model: 'gemini-2.5-flash-image', mode: 'generateContent', label: 'Vertex gemini-2.5-flash-image' },
      { baseUrl: vertexBase, model: 'imagen-3.0-generate-002', mode: 'predict', label: 'Vertex imagen-3.0-generate-002' },
      { baseUrl: vertexBase, model: 'imagen-4.0-generate-001', mode: 'predict', label: 'Vertex imagen-4.0-generate-001' },
      { baseUrl: vertexBase, model: 'gemini-2.0-flash-preview-image-generation', mode: 'generateContent', label: 'Vertex gemini-2.0-flash-preview-image-generation' },
      { baseUrl: studioBase, model: 'gemini-2.5-flash-image', mode: 'generateContent', label: 'AIStudio gemini-2.5-flash-image' },
      { baseUrl: studioBase, model: 'imagen-4.0-generate-001', mode: 'predict', label: 'AIStudio imagen-4.0-generate-001' },
      { baseUrl: studioBase, model: 'imagen-3.0-generate-002', mode: 'predict', label: 'AIStudio imagen-3.0-generate-002' }
    ];
  }

  return [
    { baseUrl: studioBase, model: 'imagen-3.0-generate-002', mode: 'predict', label: 'AIStudio imagen-3.0-generate-002' },
    { baseUrl: studioBase, model: 'imagen-4.0-generate-001', mode: 'predict', label: 'AIStudio imagen-4.0-generate-001' },
    { baseUrl: studioBase, model: 'gemini-2.5-flash-image', mode: 'generateContent', label: 'AIStudio gemini-2.5-flash-image' },
    { baseUrl: vertexBase, model: 'gemini-2.5-flash-image', mode: 'generateContent', label: 'Vertex gemini-2.5-flash-image' }
  ];
}

// ===== ЧИСТИЙ NODE.JS ОБРОБНИК PNG (ДЕКОДЕР / FLOOD-FILL / РЕСАЙЗ / КОДЕР) =====
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function isPngBuffer(buf) {
  return buf.length >= 8 && buf.subarray(0, 8).equals(PNG_SIG);
}

function convertToPngIfNeeded(buf) {
  if (isPngBuffer(buf)) return buf;
  const stamp = `${process.pid}_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const tmpIn = path.join(os.tmpdir(), `dg_in_${stamp}.bin`);
  const tmpOut = path.join(os.tmpdir(), `dg_out_${stamp}.png`);
  try {
    fs.writeFileSync(tmpIn, buf);
    const psScript =
      'Add-Type -AssemblyName System.Drawing; ' +
      `$img = [System.Drawing.Image]::FromFile('${tmpIn.replace(/'/g, "''")}'); ` +
      `$img.Save('${tmpOut.replace(/'/g, "''")}', [System.Drawing.Imaging.ImageFormat]::Png); ` +
      '$img.Dispose();';
    execFileSync('powershell', ['-NoProfile', '-Command', psScript], { stdio: 'pipe' });
    return fs.readFileSync(tmpOut);
  } finally {
    if (fs.existsSync(tmpIn)) fs.unlinkSync(tmpIn);
    if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
  }
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePng(buf) {
  if (!isPngBuffer(buf)) {
    throw new Error('Буфер не є валідним PNG-файлом.');
  }
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  let plte = null;
  let trns = null;
  const idatChunks = [];

  while (offset + 8 <= buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const chunkStart = offset + 8;
    const chunkEnd = chunkStart + len;
    if (chunkEnd + 4 > buf.length) break;

    const chunk = buf.subarray(chunkStart, chunkEnd);
    if (type === 'IHDR') {
      width = chunk.readUInt32BE(0);
      height = chunk.readUInt32BE(4);
      bitDepth = chunk[8];
      colorType = chunk[9];
      interlace = chunk[12];
    } else if (type === 'PLTE') {
      plte = chunk;
    } else if (type === 'tRNS') {
      trns = chunk;
    } else if (type === 'IDAT') {
      idatChunks.push(chunk);
    } else if (type === 'IEND') {
      break;
    }
    offset = chunkEnd + 4;
  }

  if (bitDepth !== 8 || interlace !== 0) {
    throw new Error(`Непідтримуваний формат PNG (bitDepth=${bitDepth}, interlace=${interlace}).`);
  }

  let bpp = 4;
  if (colorType === 0) bpp = 1;
  else if (colorType === 2) bpp = 3;
  else if (colorType === 3) bpp = 1;
  else if (colorType === 4) bpp = 2;
  else if (colorType === 6) bpp = 4;
  else throw new Error(`Непідтримуваний PNG colorType=${colorType}.`);

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const rowBytes = width * bpp;
  const unfilt = new Uint8Array(height * rowBytes);

  for (let y = 0; y < height; y++) {
    const srcRowStart = y * (rowBytes + 1);
    const filterType = raw[srcRowStart];
    const dstRowStart = y * rowBytes;

    for (let x = 0; x < rowBytes; x++) {
      const val = raw[srcRowStart + 1 + x];
      const a = x >= bpp ? unfilt[dstRowStart + x - bpp] : 0;
      const b = y > 0 ? unfilt[dstRowStart - rowBytes + x] : 0;
      const c = (x >= bpp && y > 0) ? unfilt[dstRowStart - rowBytes + x - bpp] : 0;

      let recon = val;
      if (filterType === 1) recon = (val + a) & 0xff;
      else if (filterType === 2) recon = (val + b) & 0xff;
      else if (filterType === 3) recon = (val + ((a + b) >> 1)) & 0xff;
      else if (filterType === 4) recon = (val + paethPredictor(a, b, c)) & 0xff;
      unfilt[dstRowStart + x] = recon;
    }
  }

  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const di = i * 4;
    if (colorType === 6) {
      rgba[di] = unfilt[di];
      rgba[di + 1] = unfilt[di + 1];
      rgba[di + 2] = unfilt[di + 2];
      rgba[di + 3] = unfilt[di + 3];
    } else if (colorType === 2) {
      const si = i * 3;
      rgba[di] = unfilt[si];
      rgba[di + 1] = unfilt[si + 1];
      rgba[di + 2] = unfilt[si + 2];
      rgba[di + 3] = 255;
    } else if (colorType === 0) {
      const g = unfilt[i];
      rgba[di] = g;
      rgba[di + 1] = g;
      rgba[di + 2] = g;
      rgba[di + 3] = 255;
    } else if (colorType === 4) {
      const si = i * 2;
      const g = unfilt[si];
      rgba[di] = g;
      rgba[di + 1] = g;
      rgba[di + 2] = g;
      rgba[di + 3] = unfilt[si + 1];
    } else if (colorType === 3) {
      const idx = unfilt[i];
      const pi = idx * 3;
      rgba[di] = plte ? plte[pi] : 0;
      rgba[di + 1] = plte ? plte[pi + 1] : 0;
      rgba[di + 2] = plte ? plte[pi + 2] : 0;
      rgba[di + 3] = (trns && idx < trns.length) ? trns[idx] : 255;
    }
  }

  return { width, height, data: rgba };
}

function makePngChunk(type, dataBuf) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(dataBuf.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, dataBuf])), 0);
  return Buffer.concat([lenBuf, typeBuf, dataBuf, crcBuf]);
}

function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const rowStride = width * 4;
  const raw = Buffer.alloc(height * (rowStride + 1));
  for (let y = 0; y < height; y++) {
    const dst = y * (rowStride + 1);
    raw[dst] = 0; // filter None
    Buffer.from(rgba.buffer, rgba.byteOffset + y * rowStride, rowStride).copy(raw, dst + 1);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    PNG_SIG,
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', compressed),
    makePngChunk('IEND', Buffer.alloc(0))
  ]);
}

function isNearWhite(r, g, b) {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  return r >= 225 && g >= 225 && b >= 225 && (maxC - minC) <= 34;
}

function removeWhiteBackground(width, height, rgba) {
  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  function enqueue(x, y) {
    const idx = y * width + x;
    if (visited[idx]) return;
    const p = idx * 4;
    if (rgba[p + 3] === 0 || isNearWhite(rgba[p], rgba[p + 1], rgba[p + 2])) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  }

  for (let x = 0; x < width; x++) {
    enqueue(x, 0);
    enqueue(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    rgba[idx * 4 + 3] = 0;
    const x = idx % width;
    const y = (idx / width) | 0;
    if (x > 0) enqueue(x - 1, y);
    if (x + 1 < width) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y + 1 < height) enqueue(x, y + 1);
  }

  // Згладжування країв на 1 піксель, щоб прибрати білий ореол
  const feather = [];
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const p = idx * 4;
      const a = rgba[p + 3];
      if (a === 0) continue;
      const touchesTransparent =
        rgba[(idx - 1) * 4 + 3] === 0 ||
        rgba[(idx + 1) * 4 + 3] === 0 ||
        rgba[(idx - width) * 4 + 3] === 0 ||
        rgba[(idx + width) * 4 + 3] === 0;
      if (!touchesTransparent) continue;
      const r = rgba[p];
      const g = rgba[p + 1];
      const b = rgba[p + 2];
      const spread = Math.max(r, g, b) - Math.min(r, g, b);
      if (r >= 198 && g >= 198 && b >= 198 && spread <= 40) {
        const lum = (r + g + b) / 3;
        const newA = Math.max(0, Math.min(a, Math.round((255 - lum) * 3.6)));
        feather.push([p, newA]);
      }
    }
  }
  for (let i = 0; i < feather.length; i++) {
    rgba[feather[i][0] + 3] = feather[i][1];
  }
}

function bilinearSampleRegion(src, srcW, srcH, sx0, sy0, sw, sh, dstW, dstH) {
  const out = new Uint8Array(dstW * dstH * 4);
  for (let dy = 0; dy < dstH; dy++) {
    const fy = sy0 + ((dy + 0.5) * sh) / dstH - 0.5;
    const y0 = Math.max(0, Math.min(srcH - 1, Math.floor(fy)));
    const y1 = Math.max(0, Math.min(srcH - 1, y0 + 1));
    const wy = Math.max(0, fy - y0);

    for (let dx = 0; dx < dstW; dx++) {
      const fx = sx0 + ((dx + 0.5) * sw) / dstW - 0.5;
      const x0 = Math.max(0, Math.min(srcW - 1, Math.floor(fx)));
      const x1 = Math.max(0, Math.min(srcW - 1, x0 + 1));
      const wx = Math.max(0, fx - x0);

      const i00 = (y0 * srcW + x0) * 4;
      const i10 = (y0 * srcW + x1) * 4;
      const i01 = (y1 * srcW + x0) * 4;
      const i11 = (y1 * srcW + x1) * 4;

      const w00 = (1 - wx) * (1 - wy);
      const w10 = wx * (1 - wy);
      const w01 = (1 - wx) * wy;
      const w11 = wx * wy;

      const a = src[i00 + 3] * w00 + src[i10 + 3] * w10 + src[i01 + 3] * w01 + src[i11 + 3] * w11;
      const di = (dy * dstW + dx) * 4;
      if (a <= 0.5) {
        out[di + 3] = 0;
        continue;
      }
      // Premultiplied alpha interpolation prevents dark/white fringe halos
      const r =
        (src[i00] * src[i00 + 3] * w00 +
          src[i10] * src[i10 + 3] * w10 +
          src[i01] * src[i01 + 3] * w01 +
          src[i11] * src[i11 + 3] * w11) /
        a;
      const g =
        (src[i00 + 1] * src[i00 + 3] * w00 +
          src[i10 + 1] * src[i10 + 3] * w10 +
          src[i01 + 1] * src[i01 + 3] * w01 +
          src[i11 + 1] * src[i11 + 3] * w11) /
        a;
      const b =
        (src[i00 + 2] * src[i00 + 3] * w00 +
          src[i10 + 2] * src[i10 + 3] * w10 +
          src[i01 + 2] * src[i01 + 3] * w01 +
          src[i11 + 2] * src[i11 + 3] * w11) /
        a;

      out[di] = Math.round(r);
      out[di + 1] = Math.round(g);
      out[di + 2] = Math.round(b);
      out[di + 3] = Math.round(a);
    }
  }
  return out;
}

function processImageBuffer(rawBytes, outPath, removeBg, targetSize) {
  const pngBytes = convertToPngIfNeeded(rawBytes);
  const { width, height, data } = decodePng(pngBytes);

  if (!removeBg) {
    const resized = bilinearSampleRegion(data, width, height, 0, 0, width, height, targetSize, targetSize);
    for (let i = 3; i < resized.length; i += 4) resized[i] = 255;
    fs.writeFileSync(outPath, encodePng(targetSize, targetSize, resized));
    return;
  }

  removeWhiteBackground(width, height, data);

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 12) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const cropX = maxX >= minX ? minX : 0;
  const cropY = maxY >= minY ? minY : 0;
  const cropW = maxX >= minX ? maxX - minX + 1 : width;
  const cropH = maxY >= minY ? maxY - minY + 1 : height;

  const pad = Math.max(8, Math.round(targetSize * 0.06));
  const inner = targetSize - pad * 2;
  const scale = Math.min(inner / Math.max(1, cropW), inner / Math.max(1, cropH));
  const scaledW = Math.max(1, Math.round(cropW * scale));
  const scaledH = Math.max(1, Math.round(cropH * scale));

  const scaled = bilinearSampleRegion(data, width, height, cropX, cropY, cropW, cropH, scaledW, scaledH);
  const out = new Uint8Array(targetSize * targetSize * 4);
  const pasteX = Math.floor((targetSize - scaledW) / 2);
  const pasteY = Math.max(Math.floor(pad / 2), targetSize - pad - scaledH);

  for (let y = 0; y < scaledH; y++) {
    const ty = pasteY + y;
    if (ty < 0 || ty >= targetSize) continue;
    for (let x = 0; x < scaledW; x++) {
      const tx = pasteX + x;
      if (tx < 0 || tx >= targetSize) continue;
      const si = (y * scaledW + x) * 4;
      const di = (ty * targetSize + tx) * 4;
      out[di] = scaled[si];
      out[di + 1] = scaled[si + 1];
      out[di + 2] = scaled[si + 2];
      out[di + 3] = scaled[si + 3];
    }
  }

  fs.writeFileSync(outPath, encodePng(targetSize, targetSize, out));
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  fs.mkdirSync(ASSETS_DIR, { recursive: true });

  if (opts.processTarget && opts.processSrc) {
    const needle = opts.processTarget.trim().toLowerCase();
    const spec = ASSET_SPECS.find(
      (s) => s.filename.toLowerCase() === needle || path.basename(s.filename, '.png').toLowerCase() === needle
    );
    if (!spec) {
      console.error(`[Помилка] Невідомий спрайт для обробки: ${opts.processTarget}`);
      process.exit(1);
    }
    const rawBytes = fs.readFileSync(opts.processSrc);
    const outPath = path.join(ASSETS_DIR, spec.filename);
    processImageBuffer(rawBytes, outPath, spec.removeBg, spec.size);
    const note = spec.removeBg ? 'прозорий фон' : 'безшовна текстура';
    console.log(`[Готово] Оброблено ${spec.filename} (${spec.size}x${spec.size}, ${note})`);
    return;
  }

  const apiKey = resolveApiKey();
  let specs = ASSET_SPECS;
  if (opts.only) {
    const needle = opts.only.trim().toLowerCase();
    specs = ASSET_SPECS.filter(
      (s) => s.filename.toLowerCase() === needle || path.basename(s.filename, '.png').toLowerCase() === needle
    );
    if (!specs.length) {
      console.error(`[Помилка] Невідомий спрайт: ${opts.only}`);
      process.exit(1);
    }
  }

  let candidates = buildEndpointCandidates(apiKey, opts.model);
  let activeEndpointLabel = null;
  let okCount = 0;
  let skipCount = 0;
  let failCount = 0;

  console.log(`Починаю генерацію ${specs.length} артів у ${ASSETS_DIR}...`);

  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    const outPath = path.join(ASSETS_DIR, spec.filename);
    if (fs.existsSync(outPath) && !opts.force) {
      console.log(`[${i + 1}/${specs.length}] Пропущено ${spec.filename} (вже існує; --force для перезапису)`);
      skipCount++;
      continue;
    }

    console.log(`[${i + 1}/${specs.length}] Генерую ${spec.filename}...`);
    let rawBytes = null;
    const errors = [];

    for (let cIdx = 0; cIdx < candidates.length; cIdx++) {
      const cand = candidates[cIdx];
      try {
        rawBytes =
          cand.mode === 'predict'
            ? await callImagenPredict(cand.baseUrl, cand.model, apiKey, spec.prompt)
            : await callGenerateContent(cand.baseUrl, cand.model, apiKey, spec.prompt);
        if (activeEndpointLabel !== cand.label) {
          activeEndpointLabel = cand.label;
          console.log(`  [API] Використовується ${cand.label}`);
          // Ставимо робочий ендпоінт першим для наступних артів
          candidates = [cand].concat(candidates.filter((x) => x !== cand));
        }
        break;
      } catch (err) {
        errors.push(`${cand.label}: ${err.message}`);
      }
    }

    if (!rawBytes) {
      console.error(`  [Помилка] Не вдалося згенерувати ${spec.filename}:`);
      errors.forEach((e) => console.error(`    - ${e}`));
      failCount++;
      continue;
    }

    processImageBuffer(rawBytes, outPath, spec.removeBg, spec.size);
    const note = spec.removeBg ? 'прозорий фон' : 'безшовна текстура';
    console.log(`  [Готово] Збережено ${spec.filename} (${spec.size}x${spec.size}, ${note})`);
    okCount++;

    if (i < specs.length - 1) await sleep(800);
  }

  console.log(`\nПідсумок: згенеровано=${okCount}, пропущено=${skipCount}, помилок=${failCount}.`);
  if (failCount > 0) process.exit(2);
}

main().catch((err) => {
  console.error('[Критична помилка]', err.message || err);
  process.exit(1);
});

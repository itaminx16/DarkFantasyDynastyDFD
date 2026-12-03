#!/usr/bin/env node
'use strict';

/**
 * Генератор музики та звукових ефектів у стилі Battle Brothers через Google Lyria 3 (Gemini API).
 * Зберігає .mp3 у папку assets/audio/ та пропускає існуючі файли без --force.
 */

const fs = require('fs');
const path = require('path');

// API-ключ можна передати через змінну середовища GEMINI_API_KEY або залишити тут.
const API_KEY = 'AQ.Ab8RN6LBWPcHhxfNFpXjwacbX_yD6JOedaTTcbYOwgmZ7LNxkQ';
const AUDIO_DIR = path.join(__dirname, 'assets', 'audio');

const AUDIO_SPECS = [
  {
    filename: 'music_map.mp3',
    prompt:
      'Instrumental dark fantasy medieval travel music, acoustic lute, deep frame drum, atmospheric wind, melancholic mood, Battle Brothers soundtrack style, no vocals'
  },
  {
    filename: 'music_battle.mp3',
    prompt:
      'Instrumental grim dark medieval tactical battle music, heavy war drums, low brass horns, tense rhythmic strings, aggressive percussion, no vocals'
  },
  {
    filename: 'sfx_sword.mp3',
    prompt:
      'Sound effect of a sharp steel medieval sword slash and metallic blade clash, isolated sound effect, no music'
  },
  {
    filename: 'sfx_shield.mp3',
    prompt:
      'Sound effect of a heavy weapon hitting a wooden and iron medieval shield, dull impact thud, isolated sound effect'
  },
  {
    filename: 'sfx_arrow.mp3',
    prompt:
      'Sound effect of a wooden bowstring release and arrow whooshing fast through the air, isolated sound effect'
  },
  {
    filename: 'sfx_coins.mp3',
    prompt:
      'Sound effect of heavy gold coins clinking inside a leather pouch, medieval tavern sound, isolated sound effect'
  }
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function resolveApiKey() {
  const key = String(process.env.GEMINI_API_KEY || API_KEY || '').trim();
  if (!key) {
    throw new Error('Не знайдено API-ключ. Встановіть GEMINI_API_KEY або вкажіть API_KEY у generate_audio.js.');
  }
  return key;
}

function parseCliArgs(argv) {
  const opts = { force: false, only: '', model: '' };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--force') opts.force = true;
    else if (arg === '--only' && argv[i + 1]) opts.only = String(argv[++i]);
    else if (arg === '--model' && argv[i + 1]) opts.model = String(argv[++i]);
  }
  return opts;
}

function extractAudioBuffer(data) {
  if (!data || typeof data !== 'object') return null;

  // Interactions API outputs[]
  const outputs = data.outputs || [];
  for (const out of outputs) {
    if (out && out.data && (out.type === 'audio' || String(out.mime_type || '').startsWith('audio/'))) {
      return Buffer.from(out.data, 'base64');
    }
    const content = out && out.content;
    if (Array.isArray(content)) {
      for (const part of content) {
        if (part && part.data) return Buffer.from(part.data, 'base64');
        const inl = part && (part.inlineData || part.inline_data);
        if (inl && inl.data) return Buffer.from(inl.data, 'base64');
      }
    }
  }

  // Gemini generateContent candidates[]
  const candidates = data.candidates || [];
  for (const cand of candidates) {
    const parts = (cand.content && cand.content.parts) || [];
    for (const part of parts) {
      const inl = part.inlineData || part.inline_data;
      if (inl && inl.data) {
        return Buffer.from(inl.data, 'base64');
      }
    }
  }

  // Predict predictions[]
  const preds = data.predictions || [];
  for (const p of preds) {
    const b64 = p && (p.bytesBase64Encoded || p.audioContent || p.data);
    if (b64) return Buffer.from(b64, 'base64');
  }

  return null;
}

async function callInteractionsApi(model, apiKey, prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/interactions?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      input: prompt,
      response_modalities: ['audio']
    })
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} (Interactions ${model}): ${text.slice(0, 260)}`);
  }
  const buf = extractAudioBuffer(JSON.parse(text));
  if (!buf) throw new Error(`Interactions API (${model}) не повернув аудіо-дані.`);
  return buf;
}

async function callGenerateContentAudio(baseUrl, model, apiKey, prompt) {
  const url = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ['AUDIO'] }
    })
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} (generateContent ${model}): ${text.slice(0, 260)}`);
  }
  const buf = extractAudioBuffer(JSON.parse(text));
  if (!buf) throw new Error(`Модель ${model} не повернула base64 аудіо.`);
  return buf;
}

function buildAudioCandidates(customModel) {
  const models = customModel ? [customModel] : ['lyria-3-clip-preview', 'lyria-3-pro-preview'];
  const studioBase = 'https://generativelanguage.googleapis.com/v1beta';
  const vertexBase = 'https://aiplatform.googleapis.com/v1/publishers/google';
  const list = [];

  for (const m of models) {
    list.push({ type: 'interactions', model: m, label: `AIStudio Interactions ${m}` });
    list.push({ type: 'generateContent', baseUrl: studioBase, model: m, label: `AIStudio generateContent ${m}` });
    list.push({ type: 'generateContent', baseUrl: vertexBase, model: m, label: `Vertex generateContent ${m}` });
  }
  return list;
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  fs.mkdirSync(AUDIO_DIR, { recursive: true });

  const apiKey = resolveApiKey();
  let specs = AUDIO_SPECS;
  if (opts.only) {
    const needle = opts.only.trim().toLowerCase();
    specs = AUDIO_SPECS.filter(
      (s) => s.filename.toLowerCase() === needle || path.basename(s.filename, '.mp3').toLowerCase() === needle
    );
    if (!specs.length) {
      console.error(`[Помилка] Невідомий аудіофайл: ${opts.only}`);
      process.exit(1);
    }
  }

  let candidates = buildAudioCandidates(opts.model);
  let activeLabel = null;
  let okCount = 0;
  let skipCount = 0;
  let failCount = 0;

  console.log(`Починаю генерацію ${specs.length} аудіофайлів у ${AUDIO_DIR}...`);

  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    const outPath = path.join(AUDIO_DIR, spec.filename);
    if (fs.existsSync(outPath) && !opts.force) {
      console.log(`[${i + 1}/${specs.length}] Пропущено ${spec.filename} (вже існує; --force для перезапису)`);
      skipCount++;
      continue;
    }

    console.log(`[${i + 1}/${specs.length}] Генерую ${spec.filename}...`);
    let audioBytes = null;
    const errors = [];

    for (let cIdx = 0; cIdx < candidates.length; cIdx++) {
      const cand = candidates[cIdx];
      try {
        audioBytes =
          cand.type === 'interactions'
            ? await callInteractionsApi(cand.model, apiKey, spec.prompt)
            : await callGenerateContentAudio(cand.baseUrl, cand.model, apiKey, spec.prompt);
        if (activeLabel !== cand.label) {
          activeLabel = cand.label;
          console.log(`  [API] Використовується ${cand.label}`);
          candidates = [cand].concat(candidates.filter((x) => x !== cand));
        }
        break;
      } catch (err) {
        errors.push(`${cand.label}: ${err.message}`);
      }
    }

    if (!audioBytes) {
      console.error(`  [Помилка] Не вдалося згенерувати ${spec.filename}:`);
      errors.forEach((e) => console.error(`    - ${e}`));
      failCount++;
      continue;
    }

    fs.writeFileSync(outPath, audioBytes);
    console.log(`  [Готово] Збережено ${spec.filename} (${audioBytes.length} байтів)`);
    okCount++;

    if (i < specs.length - 1) await sleep(800);
  }

  console.log(`\nПідсумок аудіо: згенеровано=${okCount}, пропущено=${skipCount}, помилок=${failCount}.`);
  if (failCount > 0) process.exit(2);
}

main().catch((err) => {
  console.error('[Критична помилка]', err.message || err);
  process.exit(1);
});

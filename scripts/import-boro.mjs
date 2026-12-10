import ExcelJS from "exceljs";
import sharp from "sharp";
import fs from "fs";
import path from "path";

const SHEET_ID = "1cNJWU5uL1ZAPYV1RWziF8L7hbqa_z-IqgUBfKg3hDsg";
const DRIVE_KEY = process.env.DRIVE_KEY;
const CONCURRENCY = Number(process.env.CONCURRENCY) || 10; // сколько товаров обрабатывать одновременно
const ALLOW_NO_PHOTO = !!process.env.ALLOW_NO_PHOTO;       // 1 = добавлять товары без фото (images: [])
const MAX_PHOTOS = 5;
const OUT_JSON = "src/data/uk/products.json";
const IMG_DIR = "public/images/products";
const PAUSE_MS = 300; // пауза между файлами внутри одного товара

// часть названия вкладки -> slug категории в categories.json
const TABS = {
  "МАНГАЛИ": "mangaly",
  "БУРЖУЙКИ": "burzhujky",
  "ШАМПУРА": "shampury",
};

if (!DRIVE_KEY) throw new Error("Задайте DRIVE_KEY (export DRIVE_KEY=...)");

process.on("unhandledRejection", (e) => { console.error("ОШИБКА:", e); process.exit(1); });
process.on("SIGINT", () => { console.log("\nПрервано"); process.exit(130); });

const translit = (s) => {
  const m = { а: "a", б: "b", в: "v", г: "h", ґ: "g", д: "d", е: "e", є: "ye", ж: "zh", з: "z", и: "y", і: "i", ї: "yi", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ь: "", ю: "yu", я: "ya", ы: "y", э: "e", ё: "yo" };
  return s.toLowerCase().split("").map(c => m[c] ?? c).join("")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
};
const text = (v) => {
  if (v == null) return "";
  if (typeof v === "object") {
    if (v.richText) return v.richText.map(r => r.text).join("").trim();
    if ("result" in v) return text(v.result);   // ячейки с формулой
    if ("text" in v) return text(v.text);
    return "";
  }
  return v.toString().trim();
};
const num = (v) => {
  const n = Number(text(v).replace(/\s/g, "").replace(",", ".").replace(/[^\d.]/g, ""));
  return Math.round(n) || 0;
};
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const shuffle = (a) => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);

const parseSpecs = (raw) => {
  const specs = [], notes = [];
  for (const l of raw.split("\n").map(x => x.trim().replace(/^"+|"+$/g, "")).filter(Boolean)) {
    const i = l.indexOf(":");
    if (i > 0) { specs.push({ name: l.slice(0, i).trim(), value: l.slice(i + 1).trim() }); continue; }
    // "Довжина 50см" -> Довжина: 50см
    const m = l.match(/^(\p{L}[\p{L}\s]{1,25}?)\s+(\d.*)$/u);
    if (m) specs.push({ name: m[1].trim(), value: m[2].trim() });
    else notes.push(l);
  }
  return { specs, notes };
};

const timeoutFetch = (url) => fetch(url, { signal: AbortSignal.timeout(30000) });

// ---------- Google Drive ----------
const folderIdFromUrl = (url) =>
  url?.match(/folders\/([\w-]+)/)?.[1] || url?.match(/[?&]id=([\w-]+)/)?.[1] || null;

// ищем ссылку на Drive в любой колонке строки (гиперссылка или обычный текст)
const findDriveUrl = (row) => {
  for (let c = 1; c <= Math.max(row.cellCount, 15); c++) {
    const cell = row.getCell(c);
    const v = cell.value;
    const cands = [
      cell.hyperlink, v?.hyperlink,
      typeof v === "string" ? v : null,
      v?.text, v?.richText?.map(r => r.text).join(""),
    ];
    for (const s of cands) if (typeof s === "string" && /drive\.google\.com/.test(s)) return s;
  }
  return null;
};

async function listImages(folderId, tag, depth = 0) {
  const q = encodeURIComponent(`'${folderId}' in parents and trashed=false`);
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,mimeType)&pageSize=200&supportsAllDrives=true&includeItemsFromAllDrives=true&key=${DRIVE_KEY}`;
  const r = await timeoutFetch(url);
  if (!r.ok) {
    console.warn(`${tag} Drive ${r.status} для папки ${folderId}: ${(await r.text()).slice(0, 150)}`);
    return [];
  }
  const files = (await r.json()).files || [];
  let images = files.filter(f => f.mimeType.startsWith("image/"));
  if (depth < 3) {
    for (const d of files.filter(f => f.mimeType === "application/vnd.google-apps.folder")) {
      images = images.concat(await listImages(d.id, tag, depth + 1));
    }
  }
  return images;
}

// одну и ту же папку читаем один раз (у многих товаров общая папка)
const folderCache = new Map();
const listCached = (folderId, tag) => {
  if (!folderCache.has(folderId)) folderCache.set(folderId, listImages(folderId, tag));
  return folderCache.get(folderId);
};

// несколько источников: если один заблокирован, пробуем следующий
const sources = (id) => [
  `https://www.googleapis.com/drive/v3/files/${id}?alt=media&supportsAllDrives=true&key=${DRIVE_KEY}`,
  `https://lh3.googleusercontent.com/d/${id}=w1600`,
  `https://drive.google.com/thumbnail?id=${id}&sz=w1600`,
];

async function fetchImageBuffer(file) {
  for (const url of sources(file.id)) {
    try {
      const r = await timeoutFetch(url);
      const type = r.headers.get("content-type") || "";
      if (r.ok && type.startsWith("image/")) return Buffer.from(await r.arrayBuffer());
    } catch { /* пробуем следующий источник */ }
  }
  return null;
}

async function downloadImage(file, dest, tag) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const buf = await fetchImageBuffer(file);
    if (buf) {
      await sharp(buf).rotate().resize({ width: 1200, withoutEnlargement: true })
        .jpeg({ quality: 78 }).toFile(dest);
      return true;
    }
    if (attempt < 4) {
      const wait = attempt * 10000;
      console.warn(`${tag} ${file.name}: не вышло, жду ${wait / 1000}с (попытка ${attempt}/4)`);
      await sleep(wait);
    }
  }
  return false;
}

const existingPhotos = (id) =>
  fs.readdirSync(IMG_DIR)
    .filter(f => new RegExp(`^${id}-\\d+\\.jpg$`).test(f))
    .sort()
    .map(f => `/images/products/${f}`);

async function photosForProduct(id, driveUrl, tag) {
  const have = existingPhotos(id);
  if (have.length) {
    console.log(`${tag} фото уже скачаны: ${have.length}`);
    return have;
  }
  if (!driveUrl) { console.warn(`${tag} ПРИЧИНА: в строке нет ссылки на Drive`); return []; }
  const folderId = folderIdFromUrl(driveUrl);
  if (!folderId) { console.warn(`${tag} ПРИЧИНА: не удалось разобрать ссылку: ${driveUrl}`); return []; }

  const all = await listCached(folderId, tag);
  console.log(`${tag} найдено картинок: ${all.length}`);
  if (!all.length) console.warn(`${tag} ПРИЧИНА: папка пустая или недоступна (${driveUrl})`);

  const result = [];
  let n = 0;
  for (const f of shuffle(all)) {
    if (result.length >= MAX_PHOTOS) break;
    n++;
    const name = `${id}-${n}.jpg`;
    try {
      if (await downloadImage(f, path.join(IMG_DIR, name), tag)) result.push(`/images/products/${name}`);
      else console.warn(`${tag} не скачалось ${f.name}`);
    } catch (e) {
      if (e.code === "ENOSPC") { console.error("Нет места на диске"); process.exit(1); }
      console.warn(`${tag} пропущено ${f.name}: ${e.message}`);
    }
    await sleep(PAUSE_MS);
  }
  if (all.length && !result.length) console.warn(`${tag} ПРИЧИНА: картинки есть, но скачать не удалось (блокировка Google)`);
  return result;
}

// ---------- Пул параллельных задач ----------
async function runPool(items, limit, worker) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      try {
        await worker(items[i], i);
      } catch (e) {
        console.warn(`[${items[i].article}] ошибка: ${e.message}`);
      }
    }
  }));
}

// ---------- Подготовка ----------
fs.mkdirSync(IMG_DIR, { recursive: true });

let old;
try {
  old = JSON.parse(fs.readFileSync(OUT_JSON, "utf8"));
} catch (e) {
  throw new Error(`${OUT_JSON} не читается (${e.message}). Выполните: git checkout ${OUT_JSON}`);
}
const backupPath = "scripts/products.uk.backup.json";
if (!fs.existsSync(backupPath)) fs.writeFileSync(backupPath, JSON.stringify(old, null, 2));

// "shampura" — старое неверное имя категории, чистим его тоже
const REPLACE_CATS = new Set([...Object.values(TABS), "shampura"]);
const existing = old.filter(p => !REPLACE_CATS.has(p.category));
const ids = new Set(existing.map(p => p.id));
console.log(`Оставлено товаров других категорий: ${existing.length}`);

// ---------- Таблица: собираем список товаров ----------
const res = await fetch(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=xlsx`);
if (!res.ok) throw new Error("Таблица не скачалась: " + res.status);
const wb = new ExcelJS.Workbook();
await wb.xlsx.load(Buffer.from(await res.arrayBuffer()));

const tasks = [];
for (const ws of wb.worksheets) {
  const key = Object.keys(TABS).find(k => ws.name.toUpperCase().includes(k));
  if (!key) continue;

  ws.eachRow((row) => {
    const article = text(row.getCell(1).value);
    if (!/^[A-Za-z]{1,4}\d+/.test(article)) return;
    const title = text(row.getCell(3).value).replace(/\s+/g, " ");
    const id = article.toLowerCase();
    if (!title || ids.has(id)) return;
    ids.add(id);

    const driveUrl = findDriveUrl(row);
    if (!driveUrl) console.warn(`${article}: нет ссылки на Drive в строке`);

    const { specs, notes } = parseSpecs(text(row.getCell(4).value));
    tasks.push({
      article, id, title, driveUrl, specs, notes,
      category: TABS[key],
      price: num(row.getCell(6).value), // Ціна роздріб
    });
  });
}
console.log(`Товаров в таблице: ${tasks.length}, потоков: ${CONCURRENCY}${ALLOW_NO_PHOTO ? ", режим: добавлять без фото" : ""}\n`);

// ---------- Обработка ----------
const results = new Array(tasks.length).fill(null);
let done = 0, skippedNoPhoto = 0;
const save = () => fs.writeFileSync(OUT_JSON, JSON.stringify([...existing, ...results.filter(Boolean)], null, 2));
save(); // сразу убираем старые товары наших категорий

await runPool(tasks, CONCURRENCY, async (t, i) => {
  const tag = `[${t.article}]`;
  console.log(`${tag} ${t.title}`);
  const images = await photosForProduct(t.id, t.driveUrl, tag);
  done++;

  if (!images.length) {
    skippedNoPhoto++;
    console.warn(`${tag} фото нет (${done}/${tasks.length})`);
    if (!ALLOW_NO_PHOTO) return;
  }

  const { specs, notes, title } = t;
  const info = [...notes, ...specs.map(s => `${s.name}: ${s.value}`)];
  results[i] = {
    id: t.id,
    slug: translit(title) + "-" + t.id,
    title,
    category: t.category,
    subcategory: null,
    price: t.price,
    oldPrice: null,
    recommended: null,
    featured: false,
    model: t.article,
    short: info.length ? `${title}. ${info.slice(0, 3).join(", ")}.` : title,
    images,
    description: info.length ? `${title}. ${info.join(". ")}.` : title,
    specs,
    reviewsMeta: { rating: 0, count: 0 },
  };
  save();
  console.log(`${tag} готово (${done}/${tasks.length})`);
});

console.log(`\nДобавлено товаров: ${results.filter(Boolean).length}, без фото: ${skippedNoPhoto}`);
if (skippedNoPhoto) console.log("Запустите скрипт ещё раз позже: скачанные фото не повторяются, догрузятся только недостающие.");
// Membuat api/_items.js dari file "Item Library" (CSV).
// Hanya NAMA ITEM dan KATEGORI yang diambil, lalu dienkripsi karena repo ini publik.
// Kuncinya APPS_SCRIPT_TOKEN (sama dengan yang ada di Vercel), jadi jalankan ulang bila token diganti.
//   PowerShell:  $env:APPS_SCRIPT_TOKEN='...'; node tools/build-items.js "C:\...\Item Library.csv"
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');

function parseCSV(t) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c !== '"') f += c; else if (t[i + 1] === '"') { f += '"'; i++; } else q = false; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}

const file = process.argv[2], token = String(process.env.APPS_SCRIPT_TOKEN || '').trim();
if (!file || !token) { console.error('Pakai: APPS_SCRIPT_TOKEN=... node tools/build-items.js <ItemLibrary.csv>'); process.exit(1); }

const rows = parseCSV(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const head = rows.shift().map(h => h.trim().toLowerCase());
const iName = head.findIndex(h => h.startsWith('items name')), iCat = head.indexOf('category');
if (iName < 0 || iCat < 0) { console.error('Kolom "Items Name" dan "Category" tidak ditemukan.'); process.exit(1); }

const norm = s => String(s || '').replace(/\s+/g, ' ').trim().toUpperCase();   // sama dengan normT di index.html
const cats = [], seen = new Set(), items = [];
for (const r of rows) {
  const n = norm(r[iName]), c = norm(r[iCat]);
  if (!n || seen.has(n)) continue;
  seen.add(n);
  let k = cats.indexOf(c); if (k < 0) k = cats.push(c) - 1;
  items.push([n, k]);
}

const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12);
const cipher = crypto.createCipheriv('aes-256-gcm', crypto.scryptSync(token, salt, 32), iv);
const data = Buffer.concat([cipher.update(zlib.gzipSync(JSON.stringify({ cats, items }), { level: 9 })), cipher.final()]);
const out = path.join(__dirname, '..', 'api', '_items.js');
fs.writeFileSync(out, '// Daftar nama item (terenkripsi). Dibuat oleh tools/build-items.js — jangan diedit manual.\n' +
  'module.exports = ' + JSON.stringify({ salt: salt.toString('base64'), iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: data.toString('base64') }) + ';\n');
console.log(`${items.length} item, ${cats.length} kategori -> api/_items.js (${fs.statSync(out).size} byte)`);

// Penghubung Vercel -> Google Apps Script.
// Rahasia TIDAK ditulis di kode. Isi di Vercel: Settings > Environment Variables
//   APPS_SCRIPT_URL    alamat web app (berakhiran /exec)
//   APPS_SCRIPT_TOKEN  sama persis dengan CFG.TOKEN di Apps Script
// Tanpa PIN: siapa pun yang membuka alamat aplikasi bisa membaca dan mengubah data SO.

const zlib = require('zlib'), crypto = require('crypto');

const ACTIONS = ['ping', 'dataset', 'status', 'petugas', 'submit', 'baris', 'import', 'kosongkan', 'petugas_tambah'];

// Daftar nama item disimpan terenkripsi (repo publik); dibuka dengan token yang sama.
let items = null, itemsKey = '';
function bukaItems(token) {
  if (items && itemsKey === token) return items;
  const e = require('./_items.js'), b = s => Buffer.from(s, 'base64');
  const d = crypto.createDecipheriv('aes-256-gcm', crypto.scryptSync(token, b(e.salt), 32), b(e.iv));
  d.setAuthTag(b(e.tag));
  items = JSON.parse(zlib.gunzipSync(Buffer.concat([d.update(b(e.data)), d.final()])).toString('utf8'));
  itemsKey = token;
  return items;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const env = k => String(process.env[k] || '').trim();
  const url = env('APPS_SCRIPT_URL'), token = env('APPS_SCRIPT_TOKEN');
  const missing = ['APPS_SCRIPT_URL', 'APPS_SCRIPT_TOKEN'].filter(k => !env(k));
  const fail = error => res.status(200).json({ ok: false, error });

  if (req.method === 'GET') return res.status(200).json({ ok: true, proxy: true, ready: !missing.length, missing });
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Metode tidak didukung.' });
  if (missing.length) return fail('Pengaturan di Vercel belum lengkap: ' + missing.join(', ') + '. Isi di Settings > Environment Variables, lalu Redeploy.');

  let body;
  try {
    body = req.body;
    if (typeof body === 'string' || Buffer.isBuffer(body)) body = JSON.parse(String(body) || '{}');
  } catch (e) { return fail('Kiriman tidak terbaca.'); }
  if (body && body.action === 'items') {            // dijawab di sini, tidak diteruskan ke Google
    try { return res.status(200).json(Object.assign({ ok: true }, bukaItems(token))); }
    catch (e) { return fail('Daftar item tidak bisa dibuka (token di Vercel berubah?). Buat ulang dengan tools/build-items.js.'); }
  }
  if (!body || !ACTIONS.includes(body.action)) return fail('Aksi tidak dikenal.');

  try {
    const r = await fetch(url, { method: 'POST', body: JSON.stringify(Object.assign({}, body, { token })), redirect: 'follow' });
    const text = await r.text();
    try { return res.status(200).json(JSON.parse(text)); }
    catch (e) { return fail('Script di Google error atau aksesnya belum "Siapa saja". Cek Apps Script (sering karena token tanpa tanda kutip), lalu deploy Versi baru.'); }
  } catch (e) {
    return fail('Server tidak bisa menghubungi Google. Cek APPS_SCRIPT_URL di Vercel, lalu coba lagi.');
  }
};

// Penghubung Vercel -> Google Apps Script.
// Rahasia TIDAK ditulis di kode. Isi di Vercel: Settings > Environment Variables
//   APPS_SCRIPT_URL    alamat web app (berakhiran /exec)
//   APPS_SCRIPT_TOKEN  sama persis dengan CFG.TOKEN di Apps Script
// Tanpa PIN: siapa pun yang membuka alamat aplikasi bisa membaca dan mengubah data SO.

const ACTIONS = ['ping', 'dataset', 'status', 'petugas', 'submit', 'baris'];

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

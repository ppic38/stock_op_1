// Penghubung Vercel -> Google Apps Script.
// Rahasia TIDAK ditulis di kode. Isi di Vercel: Settings > Environment Variables
//   APPS_SCRIPT_URL    alamat web app (berakhiran /exec)
//   APPS_SCRIPT_TOKEN  sama persis dengan CFG.TOKEN di Apps Script
//   SANDI_ADMIN        kata sandi akun admin   (opsional)
//   SANDI_PENGISI      kata sandi akun pengisi (opsional)
// Login aktif bila SANDI_ADMIN atau SANDI_PENGISI diisi. Tanpa keduanya, siapa pun yang
// membuka alamat aplikasi bisa membaca dan mengubah data SO.

const zlib = require('zlib'), crypto = require('crypto');

const ACTIONS = ['ping', 'dataset', 'status', 'petugas', 'submit', 'baris', 'import', 'kosongkan', 'petugas_tambah', 'master', 'master_simpan', 'stok', 'stok_simpan', 'kunci', 'buka_kunci', 'pasangan', 'hitung2', 'hitung2_status', 'hitung2_simpan', 'hitung2_kunci', 'hitung2_rinci', 'koreksi2'];
// ubah daftar, upload, hapus dataset, Master Item, QTY SISTEM, buka kunci dan pasangan hitungan kedua
const KHUSUS_ADMIN = ['baris', 'import', 'kosongkan', 'master', 'master_simpan', 'stok', 'stok_simpan', 'buka_kunci', 'pasangan', 'hitung2_status', 'hitung2_rinci', 'koreksi2'];
const AKUN = { admin: 'SANDI_ADMIN', pengisi: 'SANDI_PENGISI' };
const SESI_HARI = 14;

const adaAkun = a => Object.prototype.hasOwnProperty.call(AKUN, a);
const hash = s => crypto.createHash('sha256').update(s).digest();
const sama = (a, b) => crypto.timingSafeEqual(hash(a), hash(b));
// sesi = akun.kedaluwarsa.tanda; tanda ikut berubah bila kata sandi atau token diganti
const tanda = (data, sandi, token) => crypto.createHmac('sha256', token + '\n' + sandi).update(data).digest('base64url');
function cekSesi(sesi, env, token) {
  const [akun, sampai, ttd] = String(sesi || '').split('.');
  const sandi = adaAkun(akun) ? env(AKUN[akun]) : '';
  return sandi && ttd && Number(sampai) > Date.now() && sama(ttd, tanda(akun + '.' + sampai, sandi, token)) ? akun : '';
}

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
  const login = Object.values(AKUN).some(k => env(k));
  const fail = error => res.status(200).json({ ok: false, error });

  if (req.method === 'GET') return res.status(200).json({ ok: true, proxy: true, ready: !missing.length, missing, login });
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Metode tidak didukung.' });
  if (missing.length) return fail('Pengaturan di Vercel belum lengkap: ' + missing.join(', ') + '. Isi di Settings > Environment Variables, lalu Redeploy.');

  let body;
  try {
    body = req.body;
    if (typeof body === 'string' || Buffer.isBuffer(body)) body = JSON.parse(String(body) || '{}');
  } catch (e) { return fail('Kiriman tidak terbaca.'); }
  if (!body) return fail('Kiriman tidak terbaca.');

  if (body.action === 'masuk') {
    const akun = String(body.akun || '');
    if (!login) return fail('Login belum diaktifkan di Vercel.');
    if (!adaAkun(akun)) return fail('Akun tidak dikenal.');
    const sandi = env(AKUN[akun]);
    if (!sandi) return fail(`Akun ${akun === 'admin' ? 'Admin' : 'Stock Opname'} belum punya kata sandi. Isi ${AKUN[akun]} di Vercel, lalu Redeploy.`);
    if (!sama(String(body.sandi || '').trim(), sandi)) {
      await new Promise(r => setTimeout(r, 1000));              // memperlambat tebak-tebakan
      return fail('Kata sandi salah.');
    }
    const data = akun + '.' + (Date.now() + SESI_HARI * 864e5);
    return res.status(200).json({ ok: true, akun, sesi: data + '.' + tanda(data, sandi, token) });
  }

  let peran = 'admin';
  if (login) {
    peran = cekSesi(body.sesi, env, token);
    if (!peran) return res.status(200).json({ ok: false, masuk: true, error: 'Sesi berakhir atau belum masuk. Silakan masuk lagi.' });
    if (peran !== 'admin' && KHUSUS_ADMIN.includes(body.action)) return fail('Hanya akun admin yang boleh melakukan ini.');
  }

  if (body.action === 'items') {                    // dijawab di sini, tidak diteruskan ke Google
    try { return res.status(200).json(Object.assign({ ok: true }, bukaItems(token))); }
    catch (e) { return fail('Daftar item tidak bisa dibuka (token di Vercel berubah?). Buat ulang dengan tools/build-items.js.'); }
  }
  if (!ACTIONS.includes(body.action)) return fail('Aksi tidak dikenal.');

  try {
    // hanya penghubung yang menentukan siapa admin (boleh mengoreksi yang terkunci); butuh login aktif
    const kirim = Object.assign({}, body, { token, admin: login && peran === 'admin' }); delete kirim.sesi;
    const r = await fetch(url, { method: 'POST', body: JSON.stringify(kirim), redirect: 'follow' });
    const text = await r.text();
    let j;
    try { j = JSON.parse(text); }
    catch (e) { return fail('Script di Google error atau aksesnya belum "Siapa saja". Cek Apps Script (sering karena token tanpa tanda kutip), lalu deploy Versi baru.'); }
    // hitung buta: akun pengisi tidak menerima QTY SISTEM
    if (peran !== 'admin' && body.action === 'dataset' && j && Array.isArray(j.rows)) for (const x of j.rows) { delete x.sis; delete x.h2; }
    return res.status(200).json(j);
  } catch (e) {
    return fail('Server tidak bisa menghubungi Google. Cek APPS_SCRIPT_URL di Vercel, lalu coba lagi.');
  }
};

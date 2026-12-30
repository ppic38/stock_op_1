// Penghubung Vercel -> Google Apps Script.
// Rahasia TIDAK ditulis di kode. Isi di Vercel: Settings > Environment Variables
//   APPS_SCRIPT_URL    alamat web app (berakhiran /exec)
//   APPS_SCRIPT_TOKEN  sama persis dengan CFG.TOKEN di Apps Script
//   SANDI_ADMIN        kata sandi akun admin
// Login aktif bila SANDI_ADMIN diisi. Akun Stock Opname tidak punya password akun: tiap Tim
// dibuka dengan passwordnya sendiri dari tab PASS TIM di Google Sheet (diperiksa Apps Script).
// Tanpa SANDI_ADMIN, siapa pun yang membuka alamat aplikasi bisa membaca dan mengubah data SO.
// Satu yang sengaja terbuka tanpa masuk: nama anggota tiap Tim, untuk kartu Tim di layar awal.
// SANDI_PENGISI sudah tidak dipakai, boleh dihapus.

const zlib = require('zlib'), crypto = require('crypto');

const ACTIONS = ['ping', 'dataset', 'status', 'petugas', 'submit', 'baris', 'import', 'kosongkan', 'petugas_tambah', 'master', 'master_simpan', 'stok', 'stok_simpan', 'ket_simpan', 'kunci', 'buka_kunci', 'pasangan', 'hitung2', 'hitung2_status', 'hitung2_simpan', 'hitung2_kunci', 'hitung2_rinci', 'koreksi2', 'kunci_rak', 'buka_rak', 'part2_status', 'part2_atur', 'kunci_rak2', 'buka_rak2', 'riwayat_hapus', 'riwayat_ubah', 'oper_bin', 'oper_riwayat', 'atur_item2'];
// ubah daftar, upload, hapus dataset, Master Item, QTY SISTEM, buka kunci, buka Hitungan 2 dan pasangannya, oper BIN antar Tim
const KHUSUS_ADMIN = ['baris', 'import', 'kosongkan', 'master', 'master_simpan', 'stok', 'stok_simpan', 'ket_simpan', 'buka_kunci', 'pasangan', 'hitung2_status', 'hitung2_rinci', 'koreksi2', 'buka_rak', 'part2_atur', 'buka_rak2', 'riwayat_hapus', 'riwayat_ubah', 'oper_bin', 'oper_riwayat', 'atur_item2'];
// yang boleh dipakai sesi Tim; selain ping/petugas/items hanya untuk Timnya sendiri
const AKSI_TIM = ['ping', 'petugas', 'items', 'petugas_tambah', 'dataset', 'submit', 'kunci', 'kunci_rak', 'hitung2', 'hitung2_simpan', 'hitung2_kunci', 'part2_status', 'kunci_rak2'];
const TIM_SENDIRI = ['petugas_tambah', 'dataset', 'submit', 'kunci', 'kunci_rak', 'hitung2', 'hitung2_simpan', 'hitung2_kunci', 'kunci_rak2'];
const SESI_HARI = 14;

const hash = s => crypto.createHash('sha256').update(s).digest();
const sama = (a, b) => crypto.timingSafeEqual(hash(a), hash(b));
// sesi admin = admin.kedaluwarsa.tanda; tanda ikut berubah bila kata sandi atau token diganti
// sesi Tim   = t<no>.kedaluwarsa.penandaPassword.tanda; penanda dicocokkan Apps Script di tiap permintaan
const tanda = (data, sandi, token) => crypto.createHmac('sha256', token + '\n' + sandi).update(data).digest('base64url');
const tandaTim = (data, token) => tanda(data, '\nsesi-tim', token);
const masihBerlaku = sampai => Number(sampai) > Date.now();
function cekSesi(sesi, env, token) {
  const b = String(sesi || '').split('.');
  if (b.length === 4) {
    const [akun, sampai, cap, ttd] = b;
    if (!/^t([1-9]|10)$/.test(akun) || !masihBerlaku(sampai) || !sama(ttd, tandaTim(akun + '.' + sampai + '.' + cap, token))) return null;
    return { peran: 'tim', tim: Number(akun.slice(1)), cap };
  }
  const [akun, sampai, ttd] = b, sandi = env('SANDI_ADMIN');
  return akun === 'admin' && sandi && ttd && masihBerlaku(sampai) && sama(ttd, tanda(akun + '.' + sampai, sandi, token)) ? { peran: 'admin' } : null;
}
const tunda = () => new Promise(r => setTimeout(r, 1000));      // memperlambat tebak-tebakan
async function keScript(url, isi) {
  const r = await fetch(url, { method: 'POST', body: JSON.stringify(isi), redirect: 'follow' });
  const text = await r.text();
  try { return JSON.parse(text); } catch (e) { return null; }
}
const SCRIPT_ERROR = 'Script di Google error atau aksesnya belum "Siapa saja". Cek Apps Script (sering karena token tanpa tanda kutip), lalu deploy Versi baru.';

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

// Yang dikirim tanpa sesi hanya pasangan nama dan nomor Tim yang tampil di kartu Tim.
// Nama yang belum punya Tim dan isi lain dari jawaban Google tidak ikut.
async function namaPerTim(url, token) {
  let j;
  try { j = await keScript(url, { action: 'petugas', token }); }
  catch (e) { return { ok: false, error: 'Server tidak bisa menghubungi Google. Coba lagi.' }; }
  if (!j || !j.ok) return { ok: false, error: j ? 'Daftar nama belum bisa diambil.' : SCRIPT_ERROR };
  const daftar = (j.daftar || []).filter(x => x.tim >= 1 && x.tim <= 10).map(x => ({ nama: String(x.nama), tim: x.tim }));
  return { ok: true, petugas: [...new Set(daftar.map(x => x.nama))], daftar };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const env = k => String(process.env[k] || '').trim();
  const url = env('APPS_SCRIPT_URL'), token = env('APPS_SCRIPT_TOKEN');
  const missing = ['APPS_SCRIPT_URL', 'APPS_SCRIPT_TOKEN'].filter(k => !env(k));
  const login = !!env('SANDI_ADMIN');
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
    if (!login) return fail('Login belum diaktifkan di Vercel.');
    const akun = String(body.akun || ''), sampai = Date.now() + SESI_HARI * 864e5;
    if (akun === 'admin') {
      const sandi = env('SANDI_ADMIN');
      if (!sama(String(body.sandi || '').trim(), sandi)) { await tunda(); return fail('Kata sandi salah.'); }
      const data = 'admin.' + sampai;
      return res.status(200).json({ ok: true, akun, sesi: data + '.' + tanda(data, sandi, token) });
    }
    if (akun !== 'tim') return fail('Akun tidak dikenal.');
    const tim = Number(body.tim), pass = String(body.sandi || '').trim();
    if (!Number.isInteger(tim) || tim < 1 || tim > 10) return fail('Pilih Tim dulu.');
    if (!pass) return fail('Isi password Tim.');
    let j;
    try { j = await keScript(url, { action: 'masuk_tim', token, tim, pass }); }
    catch (e) { return fail('Server tidak bisa menghubungi Google. Coba lagi.'); }
    if (!j) return fail(SCRIPT_ERROR);
    if (!j.ok) {
      if (j.salah) await tunda();
      return fail(/Aksi tidak dikenal/.test(j.error || '') ? 'Script di Google belum versi 1.7. Tempel Code.gs terbaru, lalu Deploy versi baru.' : j.error || 'Server menolak.');
    }
    const data = 't' + tim + '.' + sampai + '.' + j.cap;
    return res.status(200).json({ ok: true, akun, tim, sesi: data + '.' + tandaTim(data, token) });
  }

  let s = { peran: 'admin' };
  if (login) {
    s = cekSesi(body.sesi, env, token);
    if (!s && body.action === 'petugas') return res.status(200).json(await namaPerTim(url, token));
    if (!s) return res.status(200).json({ ok: false, masuk: true, error: 'Sesi berakhir atau belum masuk. Silakan masuk lagi.' });
    if (s.peran === 'tim') {
      if (!AKSI_TIM.includes(body.action)) return fail(KHUSUS_ADMIN.includes(body.action) ? 'Hanya akun admin yang boleh melakukan ini.' : ACTIONS.includes(body.action) ? 'Tidak tersedia untuk akun Stock Opname.' : 'Aksi tidak dikenal.');
      if (TIM_SENDIRI.includes(body.action) && Number(body.tim) !== s.tim) return res.status(200).json({ ok: false, perluPass: Number(body.tim) || 0, error: 'Isi password TIM ' + (Number(body.tim) || '?') + ' dulu.' });
    }
  }

  if (body.action === 'items') {                    // dijawab di sini, tidak diteruskan ke Google
    try { return res.status(200).json(Object.assign({ ok: true }, bukaItems(token))); }
    catch (e) { return fail('Daftar item tidak bisa dibuka (token di Vercel berubah?). Buat ulang dengan tools/build-items.js.'); }
  }
  if (!ACTIONS.includes(body.action)) return fail('Aksi tidak dikenal.');
  // halaman yang belum dimuat ulang bisa mengirim kembali item temuan yang sudah dihapus
  if (body.action === 'submit' && Array.isArray(body.temuan) && body.temuan.length && !(Number(body.app) >= 2))
    return fail('Halaman ini masih versi lama. Muat ulang (refresh) halaman, lalu kirim lagi.');

  try {
    // hanya penghubung yang menentukan siapa admin (boleh mengoreksi yang terkunci); butuh login aktif
    const kirim = Object.assign({}, body, { token, admin: login && s.peran === 'admin' });
    delete kirim.sesi; delete kirim.timSesi; delete kirim.cap;
    if (s.peran === 'tim') { kirim.timSesi = s.tim; kirim.cap = s.cap; if (TIM_SENDIRI.includes(body.action)) kirim.tim = s.tim; }
    const j = await keScript(url, kirim);
    if (!j) return fail(SCRIPT_ERROR);
    // hitung buta: akun Stock Opname tidak menerima QTY SISTEM
    if (s.peran !== 'admin' && body.action === 'dataset' && Array.isArray(j.rows)) for (const x of j.rows) { delete x.sis; delete x.h2; }
    return res.status(200).json(j);
  } catch (e) {
    return fail('Server tidak bisa menghubungi Google. Cek APPS_SCRIPT_URL di Vercel, lalu coba lagi.');
  }
};

/* e2e-hook-prompt.js — v0.9.37 extreme-hook + anti-AI-flop + Omni format (2026-12-05).
 *
 * Fikri: "pengen extreme hook supaya user pencet lebih banyak iklannya, tetep
 * jangan ai flop video". Checks the instruction sent to the AI (not the AI output)
 * for BOTH templates (presenter + hands-only) and the phone-case special case.
 */
"use strict";
const fs = require("fs"), vm = require("vm");

const ctx = { console };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + "/../src/ai.js", "utf8"), ctx);
const RMAi = ctx.window.RMAi;

let sent = null;
ctx.fetch = async (url, opts) => {
  sent = JSON.parse(opts.body).messages.map((m) => m.content).join("\n");
  return { ok: true, json: async () => ({ choices: [{ message: { content: "ok" } }] }) };
};
const cfg = { ai: { enabled: true, apiKey: "sk-test", model: "deepseek-chat",
                    baseUrl: "https://api.deepseek.com", videoPrompt: "" } };

let ok = true;
const chk = (n, c) => { console.log(`${c ? "PASS" : "FAIL"}  ${n}`); if (!c) ok = false; };

async function instructionFor(name) {
  sent = null;
  await RMAi.generateVideoPrompt(cfg, { name, price: 50000 });
  return sent || "";
}

(async () => {
  const cases = {
    presenter: await instructionFor("Rak Dapur Susun 3 Tingkat"),
    hands: await instructionFor("Tumbler stainless 500ml"),
    casing: await instructionFor("Soft Case iPhone 15 polkadot"),
  };

  for (const [mode, txt] of Object.entries(cases)) {
    // extreme hook
    chk(`${mode}: extreme hook 0-1,5 detik`, /EXTREME HOOK 0-1,5 DETIK/.test(txt));
    chk(`${mode}: frame 0 produk sudah besar di layar`, /FRAME 0 \(0\.0s\) produk SUDAH di layar, BESAR/.test(txt));
    chk(`${mode}: pilih tepat satu pola hook`, /TEPAT SATU pola hook/.test(txt) && /CRASH ZOOM/.test(txt) && /REVEAL DARI BLUR/.test(txt));
    chk(`${mode}: sound-first`, /SOUND-FIRST/.test(txt));
    chk(`${mode}: hook harus benar, tanpa klaim palsu`, /HARUS BENAR tentang produk/.test(txt) && /klaim palsu/.test(txt));
    chk(`${mode}: payoff paling lambat detik ke-4`, /paling lambat detik ke-4/.test(txt));
    // anti-flop
    chk(`${mode}: gaya UGC nyata, bukan iklan TV`, /GAYA UGC NYATA/.test(txt));
    chk(`${mode}: hindari cairan/makan/api/tombol kecil`, /cairan dituang/.test(txt) && /tombol kecil/.test(txt));
    chk(`${mode}: AI tidak menulis teks di video`, /JANGAN minta AI menulis teks/.test(txt));
    chk(`${mode}: maksimal 2 kalimat dialog`, /Dialog maksimal 2 kalimat/.test(txt));
    // Omni format
    chk(`${mode}: shot pakai timestamp`, /\[00:00-00:01\.5\]/.test(txt));
    chk(`${mode}: dialog pakai titik dua tanpa kutip`, /titik dua tanpa tanda kutip/.test(txt));
    chk(`${mode}: negative prompt = daftar kata benda`, /'Negative prompt:'/.test(txt) && /DAFTAR KATA BENDA/.test(txt));
    chk(`${mode}: rujuk gambar referensi`, /Gunakan gambar produk yang diunggah sebagai referensi utama/.test(txt));
    // existing guarantees still present
    chk(`${mode}: fidelity contract tetap ada`, /SATU-SATUNYA sumber kebenaran/.test(txt) && /tidak morphing/.test(txt));
    chk(`${mode}: larangan harga & rating tetap ada`, /LARANGAN HARGA/.test(txt) && /LARANGAN RATING/.test(txt));
    chk(`${mode}: tidak ada placeholder bocor`, !/{{[A-Z_]+}}/.test(txt));
    // removed outdated instructions
    chk(`${mode}: tidak lagi minta prompt 'sinematik'`, !/prompt video sinematik/.test(txt));
    chk(`${mode}: tidak lagi menyuruh menuang`, !/snap\/klik\/tuang\/putar/.test(txt));
  }
  chk("casing: pola hook dibatasi (tanpa dijatuhkan/dibalik)", /Hook untuk casing: pakai pola CRASH ZOOM, REVEAL DARI BLUR, atau KONTRAS EKSTREM/.test(cases.casing) && !/Hook untuk casing/.test(cases.hands));
  chk("hands: link di bio ditambahkan saat editing", /teks ditambahkan saat editing/.test(cases.hands));

  console.log(ok ? "\nHOOK PROMPT OK" : "\nADA YANG GAGAL");
  process.exit(ok ? 0 : 1);
})();

/*
  Code lookup. A code is never stored in this site. For each code the generator stores:
    index = first 10 bytes of PBKDF2-SHA256(code, salt, iter)      (hex, the map key)
    value = "P:<prize id>" (plus "|V:<Zenoti voucher>" when unique vouchers were loaded),
            padded to 64 bytes and XOR with bytes 10..73 of that same derived key
  Without the real code you can neither find an entry nor read its prize, and the slow
  PBKDF2 step makes guessing codes impractical.
*/
(function () {
  "use strict";

  var DK_LEN = 74; // 10 byte index + up to 64 bytes of encrypted payload

  function normalize(raw) {
    return String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  }

  /* ---- Minimal SHA-256 / HMAC / PBKDF2 fallback for browsers without WebCrypto ---- */
  var K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];
  function sha256(bytes) {
    var l = bytes.length, bitLen = l * 8;
    var padLen = ((l + 9 + 63) >> 6) << 6;
    var m = new Uint8Array(padLen); m.set(bytes); m[l] = 0x80;
    var dv = new DataView(m.buffer);
    dv.setUint32(padLen - 4, bitLen >>> 0); dv.setUint32(padLen - 8, Math.floor(bitLen / 4294967296));
    var h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    var w = new Array(64);
    for (var off = 0; off < padLen; off += 64) {
      for (var i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
      for (i = 16; i < 64; i++) {
        var a0 = w[i - 15], a1 = w[i - 2];
        var s0 = ((a0 >>> 7) | (a0 << 25)) ^ ((a0 >>> 18) | (a0 << 14)) ^ (a0 >>> 3);
        var s1 = ((a1 >>> 17) | (a1 << 15)) ^ ((a1 >>> 19) | (a1 << 13)) ^ (a1 >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      var A = h[0], B = h[1], C = h[2], D = h[3], E = h[4], F = h[5], G = h[6], H = h[7];
      for (i = 0; i < 64; i++) {
        var S1 = ((E >>> 6) | (E << 26)) ^ ((E >>> 11) | (E << 21)) ^ ((E >>> 25) | (E << 7));
        var t1 = (H + S1 + ((E & F) ^ (~E & G)) + K[i] + w[i]) | 0;
        var S0 = ((A >>> 2) | (A << 30)) ^ ((A >>> 13) | (A << 19)) ^ ((A >>> 22) | (A << 10));
        var t2 = (S0 + ((A & B) ^ (A & C) ^ (B & C))) | 0;
        H = G; G = F; F = E; E = (D + t1) | 0; D = C; C = B; B = A; A = (t1 + t2) | 0;
      }
      h[0] = (h[0] + A) | 0; h[1] = (h[1] + B) | 0; h[2] = (h[2] + C) | 0; h[3] = (h[3] + D) | 0;
      h[4] = (h[4] + E) | 0; h[5] = (h[5] + F) | 0; h[6] = (h[6] + G) | 0; h[7] = (h[7] + H) | 0;
    }
    var out = new Uint8Array(32), odv = new DataView(out.buffer);
    for (i = 0; i < 8; i++) odv.setUint32(i * 4, h[i]);
    return out;
  }
  function hmac(key, msg) {
    if (key.length > 64) key = sha256(key);
    var k = new Uint8Array(64); k.set(key);
    var ip = new Uint8Array(64 + msg.length), op = new Uint8Array(96);
    for (var i = 0; i < 64; i++) { ip[i] = k[i] ^ 0x36; op[i] = k[i] ^ 0x5c; }
    ip.set(msg, 64); op.set(sha256(ip), 64);
    return sha256(op);
  }
  function pbkdf2JS(pw, salt, iter, len) {
    var out = new Uint8Array(len), blocks = Math.ceil(len / 32);
    for (var b = 1; b <= blocks; b++) {
      var s = new Uint8Array(salt.length + 4); s.set(salt);
      s[salt.length + 3] = b;
      var u = hmac(pw, s), t = u.slice();
      for (var i = 1; i < iter; i++) { u = hmac(pw, u); for (var j = 0; j < 32; j++) t[j] ^= u[j]; }
      out.set(t.subarray(0, Math.min(32, len - (b - 1) * 32)), (b - 1) * 32);
    }
    return out;
  }

  function hexToBytes(hex) {
    var a = new Uint8Array(hex.length / 2);
    for (var i = 0; i < a.length; i++) a[i] = parseInt(hex.substr(i * 2, 2), 16);
    return a;
  }
  function bytesToHex(b) {
    var s = ""; for (var i = 0; i < b.length; i++) s += (b[i] < 16 ? "0" : "") + b[i].toString(16); return s;
  }

  async function derive(code, saltHex, iter) {
    var pw = new TextEncoder().encode(code), salt = hexToBytes(saltHex);
    try {
      if (window.crypto && crypto.subtle) {
        var key = await crypto.subtle.importKey("raw", pw, "PBKDF2", false, ["deriveBits"]);
        var bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt, iterations: iter }, key, DK_LEN * 8);
        return new Uint8Array(bits);
      }
    } catch (e) { /* fall through to JS */ }
    return pbkdf2JS(pw, salt, iter, DK_LEN);
  }

  /* Resolves to { code, prizeId, voucher } or null when the code is not in this batch. */
  async function lookup(raw) {
    var data = window.PURE_CODES, code = normalize(raw);
    if (!data || code.length < 6 || code.length > 16) return null;
    var dk = await derive(code, data.salt, data.iter);
    var idx = bytesToHex(dk.subarray(0, 10));
    var ct = data.map[idx];
    if (!ct) return null;
    var bytes = hexToBytes(ct), s = "";
    for (var i = 0; i < bytes.length && i < DK_LEN - 10; i++) s += String.fromCharCode(bytes[i] ^ dk[10 + i]);
    s = s.replace(/\s+$/, "");
    if (s.indexOf("P:") !== 0) return null;
    var parts = s.slice(2).split("|V:");
    return { code: code, prizeId: parts[0], voucher: parts[1] || "" };
  }

  window.PURE_LOOKUP = { lookup: lookup, normalize: normalize, _pbkdf2JS: pbkdf2JS, _hex: bytesToHex };
})();

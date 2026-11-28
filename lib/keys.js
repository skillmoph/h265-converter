const crypto = require("crypto");
const B32 = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function hmac(secret, data) { return crypto.createHmac("sha256", secret).update(data).digest(); }
function enc(buf, n) { let out = ""; for (let i = 0; i < n; i++) out += B32[buf[i] % 32]; return out; }
// Chave vitalícia: 16 chars de payload (derivado do id da transação, estável a reenvios do webhook)
// + 4 chars de assinatura. Verificável sem banco de dados.
function makeKey(secret, transactionId) {
  const payload = enc(hmac(secret + ":payload", String(transactionId)), 16);
  const sig = enc(hmac(secret + ":sig", payload), 4);
  const k = payload + sig;
  return "H265-" + k.match(/.{4}/g).join("-");
}
function verifyKey(secret, key) {
  const raw = String(key || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!raw.startsWith("H265") || raw.length !== 24) return false;
  const body = raw.slice(4);
  const payload = body.slice(0, 16), sig = body.slice(16);
  const good = enc(hmac(secret + ":sig", payload), 4);
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good));
}
function signLink(secret, target, ttlSeconds) {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const sig = hmac(secret + ":dl", target + "|" + exp).toString("hex").slice(0, 32);
  return { exp, sig };
}
function checkLink(secret, target, exp, sig) {
  if (!target || !exp || !sig || Number(exp) < Date.now() / 1000) return false;
  const good = hmac(secret + ":dl", target + "|" + exp).toString("hex").slice(0, 32);
  return good.length === String(sig).length && crypto.timingSafeEqual(Buffer.from(good), Buffer.from(String(sig)));
}
module.exports = { makeKey, verifyKey, signLink, checkLink };

const crypto = require("crypto");
const { put, list } = require("@vercel/blob");
const h = (secret, s) => crypto.createHmac("sha256", secret + ":store").update(String(s)).digest("hex").slice(0, 40);
async function save(secret, tx, rec, key, active = true) {
  const body = JSON.stringify(rec);
  const opt = { access: "public", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json" };
  await put(`orders/${h(secret, tx)}.json`, body, opt);
  await put(`keys/${h(secret, key)}.json`, JSON.stringify({ tx: rec.tx, active }), opt);
}
async function read(prefix) {
  const r = await list({ prefix, limit: 1 });
  if (!r.blobs.length) return null;
  const x = await fetch(r.blobs[0].url + "?t=" + Date.now(), { cache: "no-store" });
  return x.ok ? x.json() : null;
}
const getOrder = (secret, tx) => read(`orders/${h(secret, tx)}.json`);
const getKey = (secret, key) => read(`keys/${h(secret, key)}.json`);
module.exports = { save, getOrder, getKey };

const { makeKey, signLink } = require("../lib/keys");
const store = require("../lib/store");
module.exports = async (req, res) => {
  const secret = process.env.LICENSE_SECRET, site = process.env.SITE_URL || "";
  if (!secret) return res.status(503).json({ error: "not_configured" });
  if (req.method !== "POST") return res.status(405).end();
  const b = req.body || {};
  const tx = String(b.transaction || "").trim().toUpperCase(), email = String(b.email || "").trim().toLowerCase();
  const generic = { error: "not_found" };
  if (!/^HP[A-Z0-9]{8,24}$/.test(tx) || !email) return res.status(404).json(generic);
  const o = await store.getOrder(secret, tx);
  if (!o || o.revoked || o.email !== email) return res.status(404).json(generic);
  const key = makeKey(secret, tx);
  const mk = (t) => { const s = signLink(secret, t, 60 * 60 * 2); return `/api/download?t=${t}&e=${s.exp}&s=${s.sig}`; };
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).json({ key, windows: mk("windows"), arm: mk("mac-arm"), intel: mk("mac-intel") });
};

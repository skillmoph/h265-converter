const { makeKey } = require("../lib/keys");
const store = require("../lib/store");
const OK_EVENTS = ["PURCHASE_APPROVED", "PURCHASE_COMPLETE"];
const BAD_EVENTS = ["PURCHASE_REFUNDED", "PURCHASE_CHARGEBACK", "PURCHASE_CANCELED"];
module.exports = async (req, res) => {
  const secret = process.env.LICENSE_SECRET, hottok = process.env.HOTMART_HOTTOK;
  if (!secret || !hottok) return res.status(503).json({ error: "not_configured" });
  if (req.method !== "POST") return res.status(405).end();
  if (req.headers["x-hotmart-hottok"] !== hottok) return res.status(401).json({ error: "unauthorized" });
  const b = req.body || {};
  const d = b.data || {};
  const tx = d.purchase && d.purchase.transaction, email = d.buyer && d.buyer.email;
  if (!tx) return res.status(400).json({ error: "missing_transaction" });
  if (BAD_EVENTS.includes(b.event)) {
    const key = makeKey(secret, tx);
    await store.save(secret, tx, { tx, email: String(email || "").toLowerCase(), revoked: true }, key, false);
    return res.status(200).json({ revoked: true });
  }
  if (!OK_EVENTS.includes(b.event)) return res.status(200).json({ ignored: b.event || null });
  if (!email) return res.status(400).json({ error: "missing_email" });
  await store.save(secret, tx, { tx, email: String(email).toLowerCase(), name: (d.buyer && d.buyer.name) || "" }, makeKey(secret, tx));
  return res.status(200).json({ ok: true });
};

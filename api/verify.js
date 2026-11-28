const { verifyKey } = require("../lib/keys");
const store = require("../lib/store");
// O app chama: POST /api/verify {"key":"H265-XXXX-XXXX-XXXX-XXXX-XXXX"} -> {"valid":true|false}
module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "content-type");
  if (req.method === "OPTIONS") return res.status(204).end();
  const secret = process.env.LICENSE_SECRET;
  if (!secret) return res.status(503).json({ error: "not_configured" });
  const key = String((req.body && req.body.key) || req.query.key || "").toUpperCase().trim();
  if (!verifyKey(secret, key)) return res.status(200).json({ valid: false });
  const rec = await store.getKey(secret, key); // só vale se veio de uma compra confirmada e não foi revogada
  res.status(200).json({ valid: !!(rec && rec.active) });
};

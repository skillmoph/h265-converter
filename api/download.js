const { checkLink } = require("../lib/keys");
const INST = require("../lib/installers");
module.exports = (req, res) => {
  const secret = process.env.LICENSE_SECRET;
  if (!secret) return res.status(503).json({ error: "not_configured" });
  const { t, e, s } = req.query;
  if (!INST[t] || !checkLink(secret, t, e, s)) return res.status(403).send("Link inválido ou expirado.");
  res.setHeader("Cache-Control", "no-store");
  res.redirect(302, INST[t]);
};

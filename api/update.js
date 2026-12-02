const { verifyKey } = require("../lib/keys");
const store = require("../lib/store");
const { latest } = require("../lib/updates");
// Atualizações automáticas do app, só para licenciados.
// O app chama:  GET /api/update?key=H265-...&v=1.6.0[&platform=mac-arm|windows]  -> manifesto da versão mais nova
//               GET /api/update?key=H265-...&download=1[&platform=...]             -> redireciona para o pacote
// O app ainda confere a assinatura Ed25519 de cada atualização antes de instalar.
const SITE = process.env.SITE_URL || "https://h265converter.vercel.app";

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const secret = process.env.LICENSE_SECRET;
  if (!secret) return res.status(503).json({ error: "not_configured" });
  const key = String((req.query && req.query.key) || "").toUpperCase().trim();
  const revoked = (process.env.REVOKED_KEYS || "").split(",").map(x => x.trim().toUpperCase()).filter(Boolean);
  if (!verifyKey(secret, key) || revoked.includes(key)) return res.status(403).json({ error: "invalid_license" });
  const rec = await store.getKey(secret, key).catch(() => null); // mesma regra do /api/verify: compra confirmada e ativa
  if (!rec || !rec.active) return res.status(403).json({ error: "invalid_license" });

  const platform = String(req.query.platform || "");
  const found = await latest(platform);
  if (!found) return res.status(503).json({ error: "no_updates_published" });

  if (req.query.download) {
    const url = typeof found.packageURL === "function" ? await found.packageURL() : found.packageURL;
    if (!url) return res.status(502).json({ error: "download_unavailable" });
    return res.redirect(302, url);
  }
  const manifest = { ...found.manifest };
  delete manifest.file;
  manifest.url = SITE + "/api/update?key=" + encodeURIComponent(key) + "&download=1" + (platform ? "&platform=" + encodeURIComponent(platform) : "");
  return res.status(200).json(manifest);
};

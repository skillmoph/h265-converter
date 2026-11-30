const { verifyKey } = require("../lib/keys");
const store = require("../lib/store");
const { latestRelease, assetLocation } = require("../lib/releases");
// Atualizações automáticas do app, só para licenciados.
// O app chama:  GET /api/update?key=H265-...&v=1.5.0[&platform=mac-arm|windows]  -> manifesto da versão mais nova
//               GET /api/update?key=H265-...&download=1[&platform=...]             -> redireciona para o pacote
// Os pacotes ficam em releases do repositório PRIVADO do GitHub (RELEASES_REPO), lido com GITHUB_TOKEN (só leitura).
// O app ainda confere a assinatura Ed25519 de cada atualização antes de instalar.
const SITE = process.env.SITE_URL || "https://h265converter.vercel.app";

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const secret = process.env.LICENSE_SECRET;
  if (!secret || !process.env.GITHUB_TOKEN) return res.status(503).json({ error: "not_configured" });
  const key = String((req.query && req.query.key) || "").toUpperCase().trim();
  const revoked = (process.env.REVOKED_KEYS || "").split(",").map(x => x.trim().toUpperCase()).filter(Boolean);
  if (!verifyKey(secret, key) || revoked.includes(key)) return res.status(403).json({ error: "invalid_license" });
  const rec = await store.getKey(secret, key).catch(() => null); // mesma regra do /api/verify: compra confirmada e ativa
  if (!rec || !rec.active) return res.status(403).json({ error: "invalid_license" });

  const release = await latestRelease();
  if (!release) return res.status(502).json({ error: "releases_unavailable" });
  const assets = release.assets || [];
  // Windows: .exe + update-windows.json · Mac Apple (M1–M4): -arm64.zip + update-mac-arm.json · Mac Intel: .zip + update.json
  const platform = String(req.query.platform || "");
  const windows = platform === "windows";
  const arm = platform === "mac-arm";
  const pkg = windows ? (n => n.endsWith("-Windows-Setup.exe"))
    : arm ? (n => n.endsWith("-arm64.zip"))
    : (n => n.endsWith(".zip") && !n.endsWith("-arm64.zip"));
  const manifestName = windows ? "update-windows.json" : arm ? "update-mac-arm.json" : "update.json";

  if (req.query.download) {
    const file = assets.find(a => pkg(a.name));
    if (!file) return res.status(404).json({ error: "no_package" });
    const loc = await assetLocation(file);
    if (!loc) return res.status(502).json({ error: "download_unavailable" });
    return res.redirect(302, loc);
  }

  const manifestAsset = assets.find(a => a.name === manifestName);
  if (!manifestAsset) return res.status(404).json({ error: "no_manifest" });
  const loc = await assetLocation(manifestAsset);
  const m = loc ? await fetch(loc) : null;
  if (!m || !m.ok) return res.status(502).json({ error: "manifest_unavailable" });
  const manifest = await m.json();
  manifest.url = SITE + "/api/update?key=" + encodeURIComponent(key) + "&download=1" + (platform ? "&platform=" + encodeURIComponent(platform) : "");
  return res.status(200).json(manifest);
};

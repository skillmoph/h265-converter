// Onde ficam os pacotes de atualização:
// 1) Vercel Blob (padrão, sem configuração extra): updates/<plataforma>/update.json + o pacote com nome aleatório;
// 2) se GITHUB_TOKEN existir, releases do repositório privado RELEASES_REPO (alternativa).
const { list } = require("@vercel/blob");
const gh = require("./releases");

const PLATFORMS = {
  "mac-intel": { manifest: "update.json", pkg: n => n.endsWith(".zip") && !n.endsWith("-arm64.zip") },
  "mac-arm": { manifest: "update-mac-arm.json", pkg: n => n.endsWith("-arm64.zip") },
  windows: { manifest: "update-windows.json", pkg: n => n.endsWith("-Windows-Setup.exe") },
};
const platformOf = q => (q === "mac-arm" || q === "windows" ? q : "mac-intel");

async function fromBlob(platform) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
  const r = await list({ prefix: `updates/${platform}/` });
  const blobs = r.blobs || [];
  const m = blobs.find(b => b.pathname === `updates/${platform}/update.json`);
  if (!m) return null;
  const res = await fetch(m.url + "?t=" + Date.now(), { cache: "no-store" });
  if (!res.ok) return null;
  const manifest = await res.json();
  // O pacote é o arquivo citado no manifesto (manifest.file), enviado com sufixo aleatório.
  const pkg = blobs.find(b => manifest.file && b.pathname.startsWith(`updates/${platform}/${manifest.file}`.replace(/\.[^.]+$/, "")));
  return pkg ? { manifest, packageURL: pkg.url } : null;
}

async function fromGitHub(platform) {
  if (!process.env.GITHUB_TOKEN) return null;
  const rel = await gh.latestRelease();
  if (!rel) return null;
  const p = PLATFORMS[platform];
  const assets = rel.assets || [];
  const ma = assets.find(a => a.name === p.manifest);
  const pa = assets.find(a => p.pkg(a.name));
  if (!ma || !pa) return null;
  const loc = await gh.assetLocation(ma);
  const res = loc ? await fetch(loc) : null;
  if (!res || !res.ok) return null;
  return { manifest: await res.json(), packageURL: () => gh.assetLocation(pa) };
}

async function latest(platformQuery) {
  const platform = platformOf(platformQuery);
  return (await fromBlob(platform).catch(() => null)) || (await fromGitHub(platform).catch(() => null));
}

module.exports = { latest, platformOf };

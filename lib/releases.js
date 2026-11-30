// Arquivos guardados em releases de um repositório PRIVADO do GitHub (lidos com GITHUB_TOKEN).
const REPO = process.env.RELEASES_REPO || "skillmoph/h265-converter-releases";

function github(path, binary) {
  return fetch("https://api.github.com" + path, {
    headers: {
      authorization: "Bearer " + process.env.GITHUB_TOKEN,
      accept: binary ? "application/octet-stream" : "application/vnd.github+json",
      "user-agent": "h265converter-site",
    },
    redirect: binary ? "manual" : "follow",
  });
}

async function latestRelease() {
  const r = await github("/repos/" + REPO + "/releases/latest");
  return r.ok ? r.json() : null;
}

// Link temporário (assinado pelo GitHub) para um arquivo do release mais recente.
async function assetLocation(asset) {
  const r = await github("/repos/" + REPO + "/releases/assets/" + asset.id, true);
  return r.headers.get("location");
}

async function latestAssetLocation(test) {
  if (!process.env.GITHUB_TOKEN) return null;
  const rel = await latestRelease();
  const asset = rel && (rel.assets || []).find(a => test(a.name));
  return asset ? assetLocation(asset) : null;
}

module.exports = { latestRelease, assetLocation, latestAssetLocation };

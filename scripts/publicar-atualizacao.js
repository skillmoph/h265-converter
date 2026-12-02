// Envia uma atualização para o Vercel Blob do site (sem token do GitHub).
// Uso: node scripts/publicar-atualizacao.js <mac-intel|mac-arm|windows> <manifesto.json> <pacote>
// Precisa de BLOB_READ_WRITE_TOKEN (vem de "vercel env pull .env.local").
const fs = require("fs");
const path = require("path");
const { put } = require("@vercel/blob");

(async () => {
  const [platform, manifestPath, pkgPath] = process.argv.slice(2);
  if (!["mac-intel", "mac-arm", "windows"].includes(platform) || !manifestPath || !pkgPath) {
    console.error("Uso: node scripts/publicar-atualizacao.js <mac-intel|mac-arm|windows> <manifesto.json> <pacote>");
    process.exit(2);
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) { console.error("Falta BLOB_READ_WRITE_TOKEN (rode: npx vercel env pull .env.local)"); process.exit(2); }
  const file = path.basename(pkgPath);
  // Pacote: nome com sufixo aleatório (o endereço não dá para adivinhar; só o /api/update entrega a licenciados).
  const pkg = await put(`updates/${platform}/${file}`, fs.createReadStream(pkgPath),
    { access: "public", addRandomSuffix: true, multipart: true });
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  manifest.file = file;
  await put(`updates/${platform}/update.json`, JSON.stringify(manifest),
    { access: "public", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json", cacheControlMaxAge: 60 });
  console.log(`✅ ${platform} ${manifest.version} publicado no site (${pkg.pathname})`);
})().catch(e => { console.error("❌", e.message); process.exit(1); });

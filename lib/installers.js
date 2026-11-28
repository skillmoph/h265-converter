// URLs privadas dos instaladores (Vercel Blob com nome aleatório), definidas por variável de ambiente.
module.exports = {
  windows: process.env.INSTALLER_WINDOWS || "",
  "mac-arm": process.env.INSTALLER_MAC || process.env.INSTALLER_MAC_ARM || "",
  "mac-intel": process.env.INSTALLER_MAC || process.env.INSTALLER_MAC_INTEL || "",
};

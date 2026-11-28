# H265 Converter site

Landing page + compra/licença.

Fluxo: pagamento confirmado na Hotmart -> webhook `/api/hotmart` -> chave única vitalícia (derivada do id da transação) -> e-mail (Brevo) com a chave e links assinados de download -> `/api/download` -> instalador.
O app valida a chave em `POST /api/verify` com `{"key": "..."}`.

Variáveis de ambiente: LICENSE_SECRET, HOTMART_HOTTOK, BREVO_API_KEY, SENDER_EMAIL, SENDER_NAME (opcional), SITE_URL, INSTALLER_WINDOWS, INSTALLER_MAC_ARM, INSTALLER_MAC_INTEL, REVOKED_KEYS (opcional).

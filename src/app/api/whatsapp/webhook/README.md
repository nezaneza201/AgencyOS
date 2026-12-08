# WhatsApp webhook setup

Set the Meta app webhook callback URL to `https://YOUR_DOMAIN/api/whatsapp/webhook`, subscribe to the `messages` field, and configure the same `WHATSAPP_WEBHOOK_VERIFY_TOKEN` in Meta and the deployment environment. Set `META_APP_SECRET` to the Meta app secret so POST signatures can be validated.

Inbound messages are stored as private AgencyOS notifications for the workspace owner. The webhook does not auto-reply or let an inbound sender invoke ENZO tools. The owner can review the message and choose a response manually.

For outbound owner notifications, create and approve a WhatsApp message template with one body placeholder (for example: "AgencyOS update: {{1}}"), then configure `WHATSAPP_NOTIFY_TEMPLATE`, `WHATSAPP_NOTIFY_LANGUAGE` and `WHATSAPP_OWNER_NUMBER`. The owner number must be a WhatsApp recipient eligible under Meta's business messaging rules.

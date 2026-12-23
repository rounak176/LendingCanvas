# Adapter boundaries

The Gemini intent adapter and local SQLite demo name registry are connected. Gemini receives minimal setup/conversation context; the name registry stores unique names and hashed demo capabilities. Neither provides production customer authentication. Future modules own:

- Supabase/Postgres persistence and verified identity resolution.
- Private verification-document storage.
- Persistent LangGraph checkpoints and durable chat-job claiming.
- Additional provider adapters if required; Gemini is the current interpreter.
- Transactional outbox delivery and signed n8n webhooks.

Keep tenant/actor scope mandatory at domain boundaries. Browser configuration must never select credentials, arbitrary service URLs, roles, or database tables. The demo route only reads packaged synthetic resources; it is not a production repository implementation.

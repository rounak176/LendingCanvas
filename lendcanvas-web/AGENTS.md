# Web development conventions

- Keep web independent of backend source; consume released contracts and APIs.
- Use strict TypeScript, small components, and explicit capability registries.
- Every authored UI string/error/accessible label uses a content key. Names/IDs/amounts are data.
- Do not hand-edit `src/generated`; update/export canonical artifacts and regenerate types.
- Config selects registered capabilities. Never evaluate tenant code, raw HTML, or arbitrary expressions.
- Components use `t(key, params)`; loading belongs behind `ContentProvider`. Future remote content must be versioned, validated, and pinned.
- Keep server credentials and business authorization out of the browser.
- Clearly label synthetic/unavailable behavior; never imply a save or verification occurred.
- Run typecheck, lint, formatting checks, and build after substantive changes. Verify changed user flows in the browser.

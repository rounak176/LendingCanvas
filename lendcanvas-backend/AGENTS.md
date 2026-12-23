# Backend development conventions

- Python owns business behavior, authorization, validation, persistence, and orchestration.
- Keep FastAPI routes thin; split domains, services, and persistence adapters by responsibility.
- Keep LangGraph wiring in `chat/graph.py`; route registries remain operator-controlled.
- Derive actor/tenant scope from trusted identity. Reauthorize writes/thread resumes; never trust model output for scope or permissions.
- Canonical schema/catalog fixtures live in `src/lendcanvas/resources`. Export artifacts explicitly; do not silently mutate another repository.
- Authored user-facing text uses catalog keys. Machine prompts are separately versioned; generated website copy becomes reviewed lender content.
- Do not expose synthetic routes as real tenant endpoints or make unavailable workers appear operational.
- Publication, verification, and application transitions are server-owned domain policies.
- Keep secrets out of repository/output; never expose privileged Supabase keys in web.
- Use `uv.lock`; run Ruff, pytest, and contract checks for affected behavior.

# LendCanvas web

Independent React/TypeScript/Vite repository. Node >=22.12; exact dependencies and `package-lock.json`.

```sh
npm ci
npm run dev -- --host localhost --strictPort
```

Open http://localhost:5173. Optional `VITE_API_BASE_URL` in `.env.local` defaults to http://127.0.0.1:8000. The app loads a synthetic configuration and calls the backend's preview/chat APIs. Payloads are structurally validated; an offline backend uses bundled read-only fixtures and disables chat. No borrower answers are persisted or submitted. Never put credentials in a `VITE_*` variable.

## Source boundaries

- `src/app`: composition and local preview navigation.
- `src/features/public-site`: registered website sections.
- `src/features/applications`: guided steps, amount slider, required-answer progress, and conditional visibility.
- `src/features/dashboard`: configured metrics, pipeline, search/filter/sort controls, and a clearly marked synthetic queue with application snapshots.
- `src/features/builder`: default chat workspace, composer, transcript, proposal confirmation, live preview, and secondary JSON view.
- `src/shared/content`: content-provider interface and keyed interpolation.
- `src/shared/theme`: shared appearance tokens, top-bar toggle, and a versioned browser preference.
- `src/shared/config`: schema/catalog validation.
- `src/shared/api`: transport and explicit fixture fallback.
- `src/generated`: pinned contract artifacts and generated types; do not hand-edit.

All authored UI strings come from JSON catalogs. Names, IDs, URLs, and amounts are data. Render constraints from config instead of duplicating changeable numbers in sentences. The HTML title is resolved from a content key at bootstrap.

The backend owns canonical contracts/catalogs for this initial fixture. Export a reviewed artifact release into `src/generated/contracts`, then run `npm run contracts:types`. A standalone clone already contains pinned files and can build without a sibling backend checkout. Future hosted content implements `ContentProvider`; components keep calling `t(key, params)`.

The frontend validates structural schema, catalog ownership/shape, and content version. Backend semantic validation, identity, screening, and publication remain authoritative. The form offers a local review only; it never submits or saves. Dashboard operational actions are disabled. Production public pages will use an allowlisted publication projection: never ship lender proofs or internal production rules in a public bundle. This fixture is synthetic.

## Chat preview

The default **Build with chat** screen uses Gemini-powered Python/LangGraph preview endpoints. It accepts natural language for website names, palettes, maximum amounts, and appointments. Recent messages are sent as bounded conversation context, allowing clarifying follow-ups. Starter buttons appear only before the first user message. Later suggestions are bounded Gemini-generated replies tailored to that conversation, hidden during a pending proposal and restored after applying it. Discarding a proposal clears those suggestions. Confirm or discard a proposal before sending another request. A reserved website name is restored after reload; other edits and history reset. The top-bar **Reset preview** action asks for confirmation, restores the default website/form/dashboard, clears the conversation and entered preview details, and releases only this browser’s demo name reservation. Reset failures keep the current draft intact; resetting is disabled while a chat request is running. Raw configuration JSON is internal and has no user-facing view. Authored messages/actions/labels remain JSON content keys; model-generated conversational replies and user messages are transient data rendered as plain text, never HTML.

Website naming accepts ordinary requests such as “Could we call it Banyan Finance?” Availability and claims are backend-owned; the frontend does not decide uniqueness. Both pre-existing conflicts and a competing confirmation show the keyed “This name is already taken” message, and a losing proposal is cleared so the user can choose another. A server-issued demo token is kept in localStorage, scoped to the API origin. It only owns local-demo name reservations and is not customer authentication; never log or display it.

Gemini runs only in the Python backend through Google AI Studio credentials. The UI shows a Gemini badge or setup-needed state based on safe provider metadata; no key enters web code. Saved application/configuration data is still unconnected; only demo names persist. Backend code owns intent routing, candidate transformation, and validation. Provider failures are displayed explicitly; the browser never simulates interpretation or falls back to exact commands.

## Checks

```sh
npm run test
npm run typecheck
npm run lint
npm run format:check
npm run build
```

## Appearance and motion

The workspace defaults to a dark graphite theme, with a top-bar dark/light toggle, lilac and amber accents, rounded panels, and Lucide icons. Both modes cover chat, forms, dashboards, and borrower previews. The browser remembers the selected mode using a versioned local preference, applied before the app renders; unavailable storage does not prevent switching. Shared semantic colors live in `src/shared/theme/themes.css`. Space Grotesk is used for headings, Manrope for body copy, and IBM Plex Mono for amounts and references. Fonts have local system fallbacks. Tenant palette/radius/density tokens remain configuration-derived.

Navigation collapses to an icon rail on desktop and tablet, retaining accessible labels and tooltips. Tablets (768–1100px) start with the rail; an explicit toggle choice remains in memory while resizing. On phones, the toggle hides or shows the horizontal navigation. Chat and preview stay side by side from 768px upward, with a narrower chat column and container-aware preview components. Below 768px, the preview stacks beneath chat. Resizing or toggling the sidebar preserves the current chat draft and preview state.

Motion follows the installed Animate skill: 160ms press feedback and 200ms progress changes, using transform only. Hover feedback is gated to fine pointers, keyboard progress changes skip transitions, and reduced motion disables transitions and press transforms. No animated financial counters.

Dashboard records come from the exported, synthetic `dashboard.example.json` artifact, not production APIs. Search and filters act locally. Metrics cover the full sample queue; pipeline buttons filter it. Borrower answers remain in memory and clear when the preview is unmounted.

## Product tour and demo media

Open **Product tour** in the sidebar or top bar, or **Watch it come together** from the builder. Chat stays the initial entry point. The tour uses a layered hero, a desktop sticky creation story, scroll-synchronized preview states, and a recorded-demo gallery. Phones receive a single-column story with inline screenshots. Gallery links open the existing interactive previews.

`src/features/product-tour/tour.config.json` owns the chapter/media registry; authored copy remains in the canonical JSON catalog. The tour uses native CSS, IntersectionObserver, and a passive scroll listener batched with requestAnimationFrame; only transforms/opacity and the reveal mask animate. No motion dependency was added. Preview tab changes crossfade for pointer input; keyboard navigation stays immediate.

**Pause motion** disables tour transforms/transitions and switches GIFs to stills. OS reduced-motion preferences do the same automatically. GIFs load/play only while their cards are in view, and each card has a pause-to-still control. Cards and footer reveal once; the reveal observer watches an unclipped wrapper so hidden content can always become visible.

Three original looping GIFs and matching screenshots are in `public/media/demos`, with provenance in that folder. They were captured through the local UI using synthetic/demo states, including a real Gemini proposal and explicit confirmation. They do not demonstrate actual publication, authentication, real borrower data, or lending decisions. GIFs use stable palettes and 320ms crossfades. Regenerate with `scripts/build_demo_gifs.py` and Pillow==13.0.0, using browser screenshots. GIF/poster existence, format, loop metadata, size budget, and catalog references are checked by `npm test`.


Palette choices are shown as named color swatches on first load and when the Python/Gemini response explicitly requests them through `paletteOptions`. The model can request only the registered two-palette picker; the UI never parses prose to guess color intent. Choosing a swatch creates the usual validated, confirmed proposal. The comparison also displays the current and proposed swatches.

The application wizard uses **Continue** buttons to validate and advance each step. Its configured **Submit** action appears only on the final step, validates all visible required answers, and displays explicitly labeled preview feedback. Incomplete future steps cannot be skipped using the stepper. No real submission API or borrower persistence is connected.

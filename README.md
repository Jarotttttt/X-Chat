# X-Chat — Minimalist Open-Source AI Workspace

[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-18-blue?style=flat-square&logo=react)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![Deploy with Vercel](https://img.shields.io/badge/Deploy-Vercel-black?style=flat-square&logo=vercel)](https://vercel.com/new)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

X-Chat is a minimalist, fast, fully client-side-first AI chat workspace. All API keys and chat history stay local in your browser — there is no server database.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/Jarotttttt/X-Chat)

---

## Features

**Chat**
- Real-time SSE streaming with stop / regenerate / edit-and-resend
- Retry failed responses (errors render as distinct, restorable message states — never resent to the provider)
- Copy message, copy code, code-block language labels
- Smart auto-scroll: follows the stream only while you're at the bottom, with a scroll-to-bottom pill otherwise
- Persistent conversations (localStorage), automatic titles from the first message

**Conversations**
- Create, rename (inline), delete (with confirmation), and full-text search across titles and messages

**Providers** — one registry (`lib/providers.js`) drives Settings, the selectors, and the `/api/chat` proxy:

| Provider | Key needed | Notes |
|---|---|---|
| OpenAI | yes | GPT-4o, o1 family |
| Anthropic | yes | Claude 3.5 Sonnet/Haiku, Opus |
| xAI | yes | Grok 2, Grok Beta |
| OpenRouter | yes | hundreds of models, one key |
| DeepSeek | yes | V3 chat, R1 reasoner |
| Ollama | no | local models, default `http://localhost:11434/v1` |
| Custom | optional | any OpenAI-compatible endpoint (LM Studio, vLLM, …) |

**Settings** — per-provider API key / base URL / model / system prompt, global temperature slider, JSON export of all data, and one-click deletion of all local data and keys.

**UI** — dark, keyboard-friendly (Enter to send, Shift+Enter newline, Esc closes settings), accessible focus states, reduced-motion support, and a mobile layout with an off-canvas sidebar, 36px+ touch targets, and safe-area padding.

---

## Quick Start

```bash
git clone https://github.com/Jarotttttt/X-Chat.git
cd X-Chat
npm install
npm run dev
```

Open http://localhost:3000.

### Production

```bash
npm run build
npm run start
```

No `.env` is needed. Enter API keys via **Settings** (gear icon).

---

## Architecture

```
app/
  page.js                 — app shell: sessions, streaming, send/regenerate/edit logic
  api/chat/route.js       — stateless SSE proxy: browser key → upstream provider
components/
  Sidebar.js              — conversation list, search, rename, provider/model selectors
  ChatArea.js             — memoized message rows, markdown, code blocks, empty state
  ChatInput.js            — auto-resizing composer
  SettingsModal.js        — provider config, temperature, data management
lib/
  providers.js            — single provider registry (metadata + wire protocol)
  storage.js              — localStorage: settings, sessions, export/clear
```

Streaming path: browser → `/api/chat` (Next.js route, no storage, forwards the abort signal) → provider SSE → normalized plain-text stream → throttled (~16 fps) React updates. Completed messages are memoized so streaming never re-parses old markdown.

### Adding a provider

Append one entry to `PROVIDERS` in `lib/providers.js` (id, base URL, models, `api: 'openai' | 'anthropic'`). It immediately appears in Settings and the selectors — no other file changes.

---

## Security Considerations

- **Keys are client-side by design.** They live in `localStorage` and are posted to `/api/chat` only to avoid CORS; the route never logs or persists them and strips them from all error output.
- **URL allow-listing:** the proxy only accepts `http(s)` base URLs; `javascript:`/`data:` are rejected.
- **Markdown is rendered by react-markdown** (no raw HTML), and links get `rel="noopener noreferrer"` plus open-in-new-tab.
- **Message history sent upstream is sanitized:** client-side error markers are never included in API requests, and history is capped at 200 messages.
- Prefer running local endpoints (Ollama/LM Studio) if you don't want keys in the browser at all.

---

## Troubleshooting

- **"API key is required"** — open Settings and add the key for the selected provider.
- **401/403 from provider** — invalid key or no access to that model; check the model id.
- **"Could not reach …"** — for local servers, confirm the base URL and that the server is running (Ollama: `ollama serve`).
- **Custom model not in the dropdown** — Custom providers accept any free-text model id.
- **Conversations disappeared** — data is per-browser localStorage; check you're on the same origin/profile, or use Settings → Export for backups.

---

## License

Distributed under the [MIT License](LICENSE). © 2026 Jarot.

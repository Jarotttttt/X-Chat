# X-Chat — Minimalist Open-Source AI Workspace

[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-18-blue?style=flat-square&logo=react)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![Deploy with Vercel](https://img.shields.io/badge/Deploy-Vercel-black?style=flat-square&logo=vercel)](https://vercel.com/new)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

X-Chat adalah antarmuka chat AI minimalis, cepat, dan sepenuhnya *client-side first*. Semua kunci API dan riwayat chat tersimpan lokal di browser tanpa server database.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/jarot/x-chat)

---

## Fitur Utama

- **Multi-Provider AI**: Mendukung OpenAI (GPT-4o, GPT-4o-mini), xAI Grok (grok-beta, grok-2-vision), Anthropic Claude (Claude 3.5 Sonnet, Claude 3 Haiku), dan Custom Endpoint (Ollama, OpenRouter, LM Studio, vLLM).
- **Zero Server Storage**: API key dan percakapan disimpan langsung di `localStorage` peramban. Tidak ada database perantara, privasi 100% terjaga.
- **Real-Time SSE Streaming**: Respons teks mengalir langsung via Server-Sent Events (SSE) edge-friendly endpoint `/api/chat`.
- **Markdown & Syntax Highlighting**: Rendering kode rapi dengan Prism syntax highlighting dan tombol *One-Click Copy Code*.
- **Responsive & Modern UI**: Antarmuka responsif untuk desktop dan mobile berbalut Tailwind CSS dan Lucide icons.

---

## Quick Start

### 1. Klon Repositori

```bash
git clone https://github.com/jarot/x-chat.git
cd x-chat
```

### 2. Instal Dependensi

```bash
npm install
```

### 3. Jalankan Mode Development

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

### 4. Build Produksi

```bash
npm run build
npm run start
```

---

## Konfigurasi API Keys & Endpoints

X-Chat tidak memerlukan file `.env` untuk API key. Masukkan API key langsung via dialog **Settings** (ikon gear di pojok antarmuka):

1. **OpenAI**: Masukkan API key `sk-...`.
2. **xAI (Grok)**: Masukkan API key xAI Console.
3. **Anthropic (Claude)**: Masukkan API key `sk-ant-...`.
4. **Custom Provider**:
   - **Base URL**: Contoh `http://localhost:11434/v1` (Ollama) atau `https://openrouter.ai/api/v1` (OpenRouter).
   - **API Key**: Opsional untuk Ollama lokal, wajib untuk penyedia berbayar seperti OpenRouter.
   - **Model ID**: Nama model target (misal `llama3:8b`, `mistralai/mixtral-8x7b-instruct`).

---

## Lisensi

Didistribusikan di bawah lisensi [MIT](LICENSE). Hak Cipta (c) 2026 Jarot.

# X-Chat Design Spec (Open-Source Minimalist Multi-Provider AI Chat)

**Tanggal:** 2026-09-12  
**Status:** Disetujui Pengguna  

## 1. Tujuan
Membangun web aplikasi chat AI open-source dengan UI modern minimalis, mendukung multi-provider (Grok, Claude, OpenAI, Custom Base URL), streaming jawaban real-time, manajemen riwayat obrolan, dan penyimpanan API key secara aman di sisi klien (`localStorage`).

## 2. Arsitektur & Teknologi
- **Framework**: Next.js (App Router), React, Tailwind CSS, Lucide Icons.
- **Backend / API Route**: Next.js route `/api/chat` bertindak sebagai streaming proxy untuk menghindari masalah CORS browser saat memanggil Anthropic Claude / xAI / OpenAI.
- **Client Storage**:
  - `localStorage` untuk API keys per provider, default provider, model aktif, custom base URL, system prompt.
  - `localStorage` untuk sesi chat (percakapan, pesan, timestamp).
- **Kompatibilitas Provider**:
  - **OpenAI**: Base URL default `https://api.openai.com/v1`, models: `gpt-4o`, `gpt-4o-mini`, `o1-mini`.
  - **xAI (Grok)**: Base URL default `https://api.x.ai/v1`, models: `grok-2`, `grok-beta`.
  - **Anthropic (Claude)**: Base URL default `https://api.anthropic.com/v1`, models: `claude-3-5-sonnet-20241022`, `claude-3-5-haiku-20241022`.
  - **Custom OpenAI-Compatible**: URL bebas (misal OpenRouter `https://openrouter.ai/api/v1`, Ollama `http://localhost:11434/v1`, DeepSeek, LM Studio).
- **Deployment**: Vercel CLI & GitHub repo publik (`Jarotttttt/X-Chat`).

## 3. Desain UI Minimalis
- Dark mode murni (Slate / Zinc 950).
- Sidebar collapsible di sisi kiri: Daftar sesi obrolan, tombol *New Chat*, pemilih provider cepat, tombol *Settings*.
- Area tengah: Pesan percakapan bersih dengan avatar role, status streaming teks, blok kode dengan tombol *Copy*, dan input pesan di bagian bawah.
- Modal Pengaturan: Input API key tersamar (*password field*), input Custom Base URL, pemilih model bawaan, dan tombol tes koneksi.

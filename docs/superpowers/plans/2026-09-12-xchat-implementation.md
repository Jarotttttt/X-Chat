# X-Chat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membangun aplikasi Web Chat AI open-source dengan UI minimalis, multi-provider (Grok, Claude, OpenAI, Custom Base URL), streaming responses, dan deploy ke GitHub serta Vercel.

**Architecture:** Next.js App Router dengan Tailwind CSS di frontend, client-side localStorage untuk keamanan API keys, proxy route `/api/chat` untuk streaming respon dan bypass CORS, serta integrasi Vercel CLI.

**Tech Stack:** Next.js 14/15, React 18/19, Tailwind CSS, Lucide React, React Markdown, Vercel CLI.

**Spec:** `docs/superpowers/specs/2026-09-12-xchat-design.md`

## Global Constraints
- Direktori kerja: `D:\PROJECT BARU\x-chat`
- Port dev lokal: `3000`
- Penyimpanan API key wajib client-side (`localStorage`), tidak pernah disimpan di database atau hardcode server
- Streaming output menggunakan Server-Sent Events / ReadableStream
- GitHub repository: `Jarotttttt/X-Chat` (Public)
- Vercel Deployment: production domain

---

### Task 1: Scaffolding Proyek Next.js & Dependensi

**Files:**
- Create: `D:\PROJECT BARU\x-chat\package.json`
- Create: `D:\PROJECT BARU\x-chat\tailwind.config.js`
- Create: `D:\PROJECT BARU\x-chat\postcss.config.js`
- Create: `D:\PROJECT BARU\x-chat\next.config.mjs`
- Create: `D:\PROJECT BARU\x-chat\.gitignore`

- [x] **Step 1: Inisialisasi package.json dengan dependensi Next.js, React, Tailwind, Lucide, dan React Markdown**
- [x] **Step 2: Konfigurasi Tailwind, PostCSS, dan Next config**
- [x] **Step 3: Jalankan `npm install`**

---

### Task 2: Provider Configuration & Storage Helpers

**Files:**
- Create: `D:\PROJECT BARU\x-chat\lib\providers.js`
- Create: `D:\PROJECT BARU\x-chat\lib\storage.js`

- [x] **Step 1: Buat lib/providers.js dengan daftar default provider (OpenAI, Grok, Claude, Custom) & endpoint URL**
- [x] **Step 2: Buat lib/storage.js untuk mengelola chat sessions dan settings di localStorage**

---

### Task 3: API Streaming Proxy Route

**Files:**
- Create: `D:\PROJECT BARU\x-chat\app\api\chat\route.js`

- [x] **Step 1: Implementasikan handler POST /api/chat yang menerima messages, provider, apiKey, model, baseUrl, dan mengembalikan ReadableStream (mendukung format OpenAI-compatible & Anthropic Messages API)**

---

### Task 4: Layout & Minimalist Global Styling

**Files:**
- Create: `D:\PROJECT BARU\x-chat\app\globals.css`
- Create: `D:\PROJECT BARU\x-chat\app\layout.js`

- [x] **Step 1: Konfigurasi globals.css dengan tema dark murni minimalis, scrollbar tipis, dan styling markdown**
- [x] **Step 2: Buat layout.js dengan metadata X-Chat dan font Inter**

---

### Task 5: UI Components (Sidebar, ChatArea, ChatInput, SettingsModal)

**Files:**
- Create: `D:\PROJECT BARU\x-chat\components\Sidebar.js`
- Create: `D:\PROJECT BARU\x-chat\components\SettingsModal.js`
- Create: `D:\PROJECT BARU\x-chat\components\ChatInput.js`
- Create: `D:\PROJECT BARU\x-chat\components\ChatArea.js`

- [x] **Step 1: Buat SettingsModal untuk memasukkan API key, Custom Base URL, dan pilih model**
- [x] **Step 2: Buat Sidebar untuk daftar sesi chat, tombol New Chat, dan tombol Pengaturan**
- [x] **Step 3: Buat ChatInput dengan textarea auto-resize, tombol kirim, dan tombol stop**
- [x] **Step 4: Buat ChatArea dengan format gelembung pesan, tombol copy code, dan efek streaming**

---

### Task 6: Main Chat Page Integration

**Files:**
- Create: `D:\PROJECT BARU\x-chat\app\page.js`

- [x] **Step 1: Hubungkan state obrolan, pemanggilan API streaming, penggantian model, dan penyimpanan sesi di page.js**

---

### Task 7: Verifikasi Build & Pengujian Lokal

**Files:**
- Test: Next.js build verification

- [x] **Step 1: Jalankan `npm run build` untuk memastikan tidak ada kesalahan kompilasi atau dependensi**
- [x] **Step 2: Buat README.md yang rapi dan dokumentasi open-source lengkap**

---

### Task 8: Git Commit, GitHub Push & Vercel Deployment

**Files:**
- Deploy ke Vercel dan GitHub

- [ ] **Step 1: Git init, commit semua kode sumber**
- [ ] **Step 2: Buat repositori publik `Jarotttttt/X-Chat` di GitHub dan push branch main**
- [ ] **Step 3: Deploy ke Vercel via Vercel CLI (`vercel --prod`)**

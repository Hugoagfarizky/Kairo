# Kairo

**Kairo** adalah aplikasi desktop Windows ringan berbasis **Rust (Tauri v2)** + React + TypeScript + Tailwind CSS bergaya **Monochrome Bento** untuk melacak project repository GitHub yang belum selesai maupun yang sudah selesai, mengelola checklist sub-task per repo, serta mencatat rencana repo baru — dilengkapi **MCP Server** agar dapat dikelola langsung oleh agen AI.

🌐 **Live Web Preview**: https://hugoagfarizky.github.io/Kairo/
*(Versi web preview menyimpan data di `localStorage` browser; versi desktop menyimpan secara atomik di `%APPDATA%\Kairo\data.json`)*

---

## Fitur Utama
- **Pemisahan Project Repo**: Pisahkan dengan jelas antara **Belum Selesai**, **Selesai**, dan **Semua** beserta badge jumlah & filter cepat.
- **Checklist Sub-Task per Repo**: Catat bagian mana yang belum selesai, centang progres secara interaktif, edit inline, dan pantau lewat progress bar & cincin progres `x/y`.
- **Rencana Repo**: Simpan daftar ide repo masa depan beserta rencana fiturnya, lalu ubah menjadi **Project Repo (Belum Selesai)** dalam 1 klik (*Mulai Kerjakan*).
- **Dashboard Monochrome Bento**: Kartu hero *Ringkasan Repo*, grafik kurva *Aktivitas 7 Hari*, cincin konsentris *Progres Total*, *Fokus Checklist*, dan dukungan **Mode Terang & Mode Gelap**.
- **100% Offline + Backup JSON**: Penyimpanan lokal atomik + fitur Export/Import backup `.json`.
- **Integrasi MCP Server + Auto-Sync**: Server MCP lokal (`mcp/server.ts`) menyediakan 9 tool (`list_repos`, `get_repo`, `add_repo`, `update_repo`, `promote_plan`, `delete_repo`, `add_checklist_item`, `toggle_checklist_item`, `delete_checklist_item`) dengan *file watcher* live sync ke aplikasi desktop.

---

## Menjalankan Secara Lokal

```bash
npm install

# Mode pengembangan (Vite + Electron)
npm run dev

# Typecheck & unit test
npm run typecheck
npm test

# Build installer & portable Windows (.exe di folder release/)
npm run build:win

# Build & update instalasi Windows secara cepat
npm run update:desktop
```

## Konfigurasi MCP Server

Build server MCP:

```bash
npm run build:mcp
```

Lalu daftarkan di `mcp_config.json`:

```json
{
  "mcpServers": {
    "kairo": {
      "command": "node",
      "args": ["<path-ke-repo>/dist-mcp/server.js"]
    }
  }
}
```

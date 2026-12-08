# DeskCanvas · Widget Engine Studio v2.0

A customizable Windows desktop live wallpaper and integrated workspace/note-taking engine built with **Electron**, **React**, **TypeScript**, **Tailwind CSS**, and **Win32 API (`koffi`)**.

## Features

- **Live Animated Wallpapers**:
  - **Twilight Horizon** (default animated twilight mountains, stars, drifting clouds, shimmering lake & ship)
  - **Cosmic Nebula**, **Aurora Mesh**, **Matrix Rain**, **Synthwave 80s**, **Zen Clock**, **Local MP4/WebM Video**, and **Custom Web Shader URL**
- **Desktop Widgets & Movable Note Icons**:
  - **Music / Audio Visualizer** (`Now Playing`, live animated bars, built-in ambient lofi tones + local audio file support)
  - **Live Clock, Date & Weather**
  - **Editorial Quote Widget** (customizable serif/sans pairing & quote rotation)
  - **01 / Daily Focus & Scratchpad** (interactive checklist, progress bar, inline notes)
  - **Animated Desktop Note Icons** (draggable across the desktop with `16px` grid snap, edge docking, ghost alignment lines, click-to-edit modal, custom fonts, icon shapes & animations)
- **Workspace & App Search Bar**:
  - Search and switch to **currently running Windows applications** (`EnumWindows`)
  - Search and launch **installed Windows apps, Start Menu items, Desktop items, Documents**, Notes, Quotes, and Studio commands
- **Windows Integration**:
  - Uses `primaryDisplay.workArea` so the Windows taskbar stays uncovered
  - Supports **Background Layer** (behind running applications), **Windows `WorkerW`** (pinned behind desktop icons), and **Standard Window** modes, plus System Tray controls
- **Widget Engine · Studio v2.0**:
  - Custom `.ttf` / `.woff2` / `.otf` font upload & font pairing
  - Typography scale, weight, and flowing text controls
  - Drag physics & performance/battery saver toggles
  - Lock screen preview snapshot export (`.png`) & note backups (`.md`, `.txt`, `.json`)

## Getting Started

```bash
npm install
npm run build
npm start
```

Or double-click `start-deskcanvas.bat` on Windows.

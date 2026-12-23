<div align="center">

<img src="assets/logo.png" alt="Antigravity Pixel Office Logo" width="88" height="88" />

# Antigravity Pixel Office

**English** · [简体中文](README_CN.md)

**A native-feeling "Dynamic Island" pixel tech studio for Google Antigravity — watch your AI agents work, hand off tasks, and slack off in a living 2.5D Kairosoft-style office.**

**⚡ Auto-launches with Antigravity · Auto-exits on close · 0 zombie processes · 0 extra tokens**

[![License: MIT](https://img.shields.io/badge/License-MIT-f59e0b.svg?style=flat-square)](LICENSE)
[![Release](https://img.shields.io/badge/Release-v1.2.0-6366f1.svg?style=flat-square)](https://github.com/xiao346/antigravity-pixel-office/releases)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20-22c55e.svg?style=flat-square)](https://nodejs.org/)
[![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-38bdf8.svg?style=flat-square)](#1-borderless-floating-widget-that-lives-with-antigravity)
[![Extra Tokens](https://img.shields.io/badge/Extra%20Tokens-0-a855f7.svg?style=flat-square)](#safe-local--zero-account-risk)

<br />

<img src="assets/screenshots/demo-preview.gif" alt="Antigravity Pixel Office Live Demo: Auto-launch, smooth dock, collapse-to-icon, and Day/Sunset/Night shift" width="860" />

<sub>▲ <b>Live Demo</b>: Auto-pops out with Antigravity · Smooth dock & modes · Stays pinned over any window · 1-click collapse to a 58×58 floating icon · Dynamic Day / Sunset / Night sky</sub>

</div>

---

> [!TIP]
> ### Safe, Local & Zero Account Risk
> - **100% Local & Read-Only**: Only reads Antigravity's local session logs (`transcript.jsonl` & `swarm/`) on your own computer.
> - **Zero External Network Calls**: Never contacts Google/Antigravity servers, never reads credentials/cookies, and never modifies Antigravity binaries.
> - **Zero Extra Token / Quota Cost**: Uses Antigravity's official local plugin system with zero model calls — plus a built-in **1-click privacy lock (`🔒`)** that redacts project names and prompts for safe screen sharing.

---

## ✨ See It in Action

<div align="center">
  <img src="assets/screenshots/antigravity-hero.jpg" alt="Default launch inside Antigravity: borderless rounded pixel studio floating top-center" width="860" />
  <br />
  <sub>▲ <b>Default Launch Experience</b>: Opens automatically at top-center whenever Antigravity starts — borderless, titlebar-free, zero taskbar clutter; exits cleanly the moment Antigravity closes</sub>
</div>

<br />

<div align="center">
  <img src="assets/screenshots/office-working.png" alt="Full multi-agent sprint: Orchestrator + Subagents + Swarm working simultaneously" width="860" />
  <br />
  <sub>▲ <b>Multi-Agent Full Sprint</b>: Tech Manager delegating in the glass room, Executor relaying at the whiteboard, Full-Stack / Designer / Researcher / QA / Coordinator coding together with live Token & 93% golden Cache bar</sub>
</div>

<br />

<table>
  <tr>
    <td width="50%" align="center">
      <img src="assets/screenshots/widget-hud.jpg" alt="Hover-to-reveal minimal toolbar and live telemetry bar" />
      <br />
      <sub><b>Hover to Reveal Controls</b>: Click the top-left green dot to shrink into a floating icon, snap top-center / top-right, switch single/multi-session view, monitor live Tokens & Cache</sub>
    </td>
    <td width="50%" align="center">
      <img src="assets/screenshots/office-lounge.jpg" alt="Pure borderless canvas and Dropout Bear Lo-Fi party" />
      <br />
      <sub><b>Move Away for Pure Canvas</b>: Toolbar & telemetry auto-hide seamlessly; Dropout Bear kicks off a neon Lo-Fi vinyl party when idle</sub>
    </td>
  </tr>
</table>

<details>
<summary>🌇 Click to view: Sunset Window & Mascot Easter Egg</summary>
<br />
<div align="center">
  <img src="assets/screenshots/office-sunset.png" alt="Sunset window lighting and Dropout Bear interaction" width="820" />
</div>
</details>

---

## 🚀 Why Developers Love It

### 1. Borderless Floating Widget That Lives With Antigravity
Install once, forget manual startup scripts forever:
- **Auto-Starts on Launch**: Opening Antigravity automatically pops out the borderless pixel office pinned at top-center (controls auto-hide when your mouse leaves).
- **1-Click Collapse to Floating Icon**: Need full screen space while reading docs or browsing? Click the **top-left green dot** to shrink into a `58×58` rounded company icon (click-through padding, live breathing activity dot, draggable anywhere, pauses canvas rendering for near-zero CPU). **Click the icon again** to expand right back.
- **Instant Synced Exit**: Closing Antigravity triggers a parent-process watchdog that immediately closes the widget — **zero leftover background processes**.
- **Native-Grade Desktop Shells**:
  - **Windows**: Zero-dependency Win32 borderless rounded clipping + smooth 120Hz drag/resize without browser first-run popups.
  - **macOS**: Built-in zero-dependency native Swift `NSPanel + WKWebView` (auto-compiled locally on first run, floats cleanly over full-screen Spaces); automatic fallback on Linux / systems without `swiftc`.
- **Native Sidebar Included**: Also available inside Antigravity's built-in side pane (click `🪟` in the sidebar header to toggle the floating widget anytime, or set `PIXEL_OFFICE_NO_WIDGET=1` for sidebar-only mode).

### 2. Single-Agent Specialist Relay × Multi-Agent 1:1 Mapping
Zero configuration — automatically detects how Antigravity is working right now:
- **Single-Agent Specialist Relay**: Even when running just 1 main agent, strictly **1 seat** is occupied (never faking busy crowds), while the right specialist smoothly relays in based on live tool activity (reading code → Researcher, editing UI/images → Designer, coding → Full-Stack, testing → QA, planning → Coordinator, decisions/errors → Manager) with face-to-face handoff dialogue and flying task cards.
- **Orchestrator Relay**: Glass-room Tech Manager & whiteboard Executor pass blueprints back and forth in real time.
- **Subagents Dispatch**: Spawning subagents launches paper planes and seats the matching specialist immediately.
- **`/swarm` Team Sync**: Automatically reflects swarm roster members, `@mention` bubble conversations, and progress check-ins.

### 3. Strictly 1:1 Real Activity × Living Slacking Ecosystem
No fake "always typing" loops — **if 2 agents are running, exactly 2 pixel employees sit at desks; if 0 are running, everyone clocks out**. Idle teammates leave their desks to brew double espresso, browse bookshelves, pet the server-room orange cat, vent on the orange sofa, or spin Lo-Fi vinyl records.

| Character | Role | Triggered By | Slacking / Easter Egg |
| :--- | :--- | :--- | :--- |
| **Tech Manager** | Orchestrator / Lead | Planning, architecture, delegating subagents | Lounges on the warm orange sofa |
| **Executor** | Fast Execution Agent | Whiteboard runs, shell commands, rapid edits | Pulls double espresso at the coffee bar |
| **Full-Stack Dev** | Core Engineering | Writing code, builds, backend services | Sips pour-over coffee |
| **Designer** | UI / Visual & Media | Styling, frontend UI, image generation | Spins Lo-Fi vinyl with headphones |
| **Researcher** | Codebase & Web Search | Reading files, grep/search, web lookup | Flips books by the shelf |
| **QA Engineer** | Testing & Browser QA | Running tests, linting, browser verification | Pets the chubby orange server cat |
| **Coordinator** | Task & Swarm Tracking | Updating checklists, plans, swarm status | Chills with a throw pillow on the sofa |
| **Dropout Bear** | Studio Mascot | Roams freely cheering the crew on | Triggers neon party near Designer · click 5× for confetti |
| **Server Cat** | Server Room Guardian | Sits atop the rack sensing live Cache Hit % | Turns into a golden Lucky Cat at ≥90% cache · walks on keyboards |

### 4. Zero Overhead · Live Telemetry · Recording Friendly
- **Incremental `O(delta)` Local Tailer**: Sub-30ms file watching with zero polling spam; automatically pauses canvas rendering when hidden or collapsed.
- **Real-Time Telemetry & Multi-Session View**: Displays live input/output Tokens and golden Cache savings bar (`≥90%`), plus 1-click toggle between **Current Session** and **Multi-Session Floor** overview.
- **Built-In Quick Toggles**: Privacy redaction lock (`🔒`), Auto / Day / Sunset / Night sky cycle, and click-any-employee cards to inspect status or jump straight to sub-conversations & edited files.

---

## ⚡ 30-Second Quick Install

**Requirement**: Node.js `>= 20` (zero external runtime dependencies — clone and run)

```bash
# 1. Clone the repository
git clone https://github.com/xiao346/antigravity-pixel-office.git
cd antigravity-pixel-office

# 2. Build and install directly into Antigravity (~/.gemini/config/plugins/antigravity-pixel-office)
npm run install:plugin
```

**Restart Antigravity** (or enable **Pixel Office** in the Plugins Manager). From now on, your borderless pixel studio will launch and exit automatically alongside Antigravity!

### Standalone & Preview Modes

```bash
# Launch floating always-on-top desktop widget standalone
npm run widget          # Dock top-center
npm run widget:right    # Dock top-right

# Launch standalone browser preview (http://127.0.0.1:4173/)
npm run dev
```

---

## 🗂️ Project Structure

```text
antigravity-pixel-office/
├── packages/
│   ├── core/       # Read-only log discovery, O(delta) incremental tailer & OS file watcher
│   ├── web/        # 2.5D isometric pixel renderer, A* pathfinding, props & social director
│   ├── widget/     # Windows Win32 borderless bridge + macOS native Swift NSPanel shell
│   ├── plugin/     # Antigravity sidecar server & one-command plugin installer
│   └── server/     # Zero-dependency standalone local preview server (SSE push)
├── themes/
│   └── kairosoft-retro/  # Retro Kairosoft-style sprites, props & window themes (CC0-1.0)
├── assets/         # Logo, animated demo GIF & screenshots
└── tools/          # Sprite extraction & window artwork helper scripts
```

---

## 📄 License

Licensed under the [MIT License](LICENSE). Built-in retro Kairosoft-style pixel art assets (`themes/kairosoft-retro/`) are released under **CC0-1.0** — feel free to remix, reskin, and build your own custom studio themes!

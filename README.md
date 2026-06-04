# ✦ AI Code Tutor

A free, cross-platform desktop app that teaches you how to fix your code — then fixes it for you.

**Works on Windows, Mac, and Linux. No API key needed. AI runs 100% on your computer.**

---

## What it does

1. Paste your code into the editor
2. Select the lines you want to understand (or leave blank for the whole file)
3. Click **✦ Teach Me How to Fix It**
4. Read the lesson — it explains every issue in plain English
5. Click **✅ Apply Fix** to automatically replace your code with the fixed version

---

## Setup (2 steps)

### Step 1 — Install Ollama (free local AI)

Ollama runs AI models on your own computer for free.

| OS | Instructions |
|---|---|
| **Windows** | Download installer from [ollama.com](https://ollama.com) |
| **Mac** | Download `.dmg` from [ollama.com](https://ollama.com) |
| **Linux** | Run: `curl -fsSL https://ollama.com/install.sh \| sh` |

### Step 2 — Download an AI model

Open a terminal and run:

```bash
ollama pull llama3.2
```

This downloads the AI model (~2GB). You only do this once.
Then start Ollama:

```bash
ollama serve
```

---

## Running from source (developers)

### Requirements
- [Node.js](https://nodejs.org) v18 or higher
- Ollama installed and running

### Install & run

```bash
# Install dependencies
npm install

# Start the app
npm start
```

---

## Building the app (create .exe / .dmg / .AppImage)

```bash
# Install dependencies first
npm install

# Build for your current OS
npm run build:win      # Windows (.exe installer)
npm run build:mac      # Mac (.dmg)
npm run build:linux    # Linux (.AppImage)

# Build for all platforms at once
npm run build:all
```

Built files appear in the `dist/` folder.

> **Note:** Building for Mac requires a Mac. Building for Windows requires Windows or Linux.

---

## Supported languages

JavaScript · TypeScript · Python · C# · C++ · Java · Rust · Go · HTML · CSS · PHP · Ruby

---

## Choosing an AI model

In the sidebar you can pick which model to use. Recommendations:

| Model | Best for | Speed |
|---|---|---|
| `llama3.2` | General code (recommended) | Fast |
| `codellama` | Code-heavy tasks | Medium |
| `deepseek-coder` | Advanced code analysis | Medium |
| `phi3` | Slower computers | Very fast |
| `mistral` | Balanced | Fast |

To download any model:
```bash
ollama pull codellama
ollama pull deepseek-coder
```

---

## Project structure

```
ai-code-tutor/
├── src/
│   ├── main.js        # Electron main process (window + Ollama bridge)
│   ├── preload.js     # Secure IPC bridge
│   └── index.html     # Full UI (editor, lesson panel, fix panel)
├── assets/            # App icons
├── package.json       # Dependencies + build config
└── README.md
```

---

## Troubleshooting

**"AI Offline" in the top bar**
- Make sure Ollama is running: open a terminal and run `ollama serve`
- Click the Check Again button in the app

**App says no models found**
- Run `ollama pull llama3.2` in your terminal

**Slow responses**
- Switch to `phi3` model in the sidebar (it's smaller and faster)
- Make sure no other heavy apps are running

**Build fails**
- Make sure you have Node.js 18+ installed: `node --version`
- Run `npm install` before building

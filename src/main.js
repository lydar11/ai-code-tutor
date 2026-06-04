const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron')
const path = require('path')
const http = require('http')
const https = require('https')
const fs = require('fs')
const { execFile, spawn, exec } = require('child_process')
const { autoUpdater } = require('electron-updater')

let mainWindow
let setupWindow

// ── HELPERS ───────────────────────────────────────────────────────────────────
function isFirstRun() {
  const flagPath = path.join(app.getPath('userData'), 'setup-complete.flag')
  return !fs.existsSync(flagPath)
}
function markSetupComplete() {
  const flagPath = path.join(app.getPath('userData'), 'setup-complete.flag')
  fs.writeFileSync(flagPath, '1')
}
function getSavedChatsDir() {
  const dir = path.join(app.getPath('documents'), 'AI Code Tutor', 'Saved Chats')
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  return dir
}

// ── AUTO UPDATER ──────────────────────────────────────────────────────────────
autoUpdater.autoDownload = true
autoUpdater.autoInstallOnAppQuit = true
function setupAutoUpdater(win) {
  setTimeout(() => { autoUpdater.checkForUpdates().catch(() => {}) }, 5000)
  autoUpdater.on('update-available', (info) => {
    win.webContents.send('update-status', { type: 'downloading', version: info.version })
  })
  autoUpdater.on('download-progress', (p) => {
    win.webContents.send('update-status', { type: 'progress', percent: Math.round(p.percent) })
  })
  autoUpdater.on('update-downloaded', (info) => {
    win.webContents.send('update-status', { type: 'ready', version: info.version })
  })
  autoUpdater.on('error', () => {})
}

// ── WINDOWS ───────────────────────────────────────────────────────────────────
function createSetupWindow() {
  setupWindow = new BrowserWindow({
    width: 520, height: 620, resizable: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
    backgroundColor: '#0f0f0f', show: false,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default'
  })
  setupWindow.loadFile(path.join(__dirname, 'setup.html'))
  setupWindow.once('ready-to-show', () => setupWindow.show())
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1200, height: 780, minWidth: 900, minHeight: 600,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
    backgroundColor: '#0f0f0f', show: false,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default'
  })
  mainWindow.loadFile(path.join(__dirname, 'index.html'))
  mainWindow.once('ready-to-show', () => {
    mainWindow.show()
    setupAutoUpdater(mainWindow)
  })
}

app.whenReady().then(() => {
  if (isFirstRun()) { createSetupWindow() } else { createMainWindow() }
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createMainWindow() })
})
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })

// ── OLLAMA CHECK ──────────────────────────────────────────────────────────────
ipcMain.handle('check-ollama', async () => {
  return new Promise((resolve) => {
    const options = { hostname: '127.0.0.1', port: 11434, path: '/api/tags', method: 'GET' }
    const req = http.request(options, (res) => {
      let data = ''
      res.on('data', chunk => data += chunk)
      res.on('end', () => {
        try { resolve({ ok: true, models: JSON.parse(data).models || [] }) }
        catch { resolve({ ok: true, models: [] }) }
      })
    })
    req.on('error', (e) => resolve({ ok: false, models: [], error: e.message }))
    req.setTimeout(5000, () => { req.destroy(); resolve({ ok: false, models: [] }) })
    req.end()
  })
})

// ── INSTALL OLLAMA (Windows / Mac / Linux) ────────────────────────────────────
ipcMain.handle('install-ollama', async () => {
  const platform = process.platform

  // ── LINUX ──
  if (platform === 'linux') {
    return new Promise((resolve) => {
      exec('curl -fsSL https://ollama.com/install.sh | sh', { timeout: 120000 }, (err) => {
        if (err) { resolve({ ok: false, error: err.message }); return }
        spawn('ollama', ['serve'], { detached: true, stdio: 'ignore' }).unref()
        setTimeout(() => resolve({ ok: true }), 3000)
      })
    })
  }

  // ── MAC ──
  if (platform === 'darwin') {
    return new Promise((resolve) => {
      const tmpPath = path.join(app.getPath('temp'), 'Ollama.dmg')
      const file = fs.createWriteStream(tmpPath)
      const downloadUrl = 'https://ollama.com/download/Ollama-darwin.zip'
      https.get(downloadUrl, (res) => {
        const follow = (response) => {
          if (response.statusCode === 301 || response.statusCode === 302) {
            https.get(response.headers.location, follow)
            return
          }
          response.pipe(file)
          file.on('finish', () => {
            file.close()
            // Unzip and move to Applications
            exec(`cd /tmp && unzip -o "${tmpPath}" -d /tmp/ollama-install && mv /tmp/ollama-install/Ollama.app /Applications/Ollama.app`, (err) => {
              if (err) { resolve({ ok: false, error: err.message }); return }
              exec('open /Applications/Ollama.app', () => {
                setTimeout(() => resolve({ ok: true }), 4000)
              })
            })
          })
        }
        follow(res)
      }).on('error', (e) => resolve({ ok: false, error: e.message }))
    })
  }

  // ── WINDOWS ──
  return new Promise((resolve) => {
    const tmpPath = path.join(app.getPath('temp'), 'OllamaSetup.exe')
    const file = fs.createWriteStream(tmpPath)
    const downloadUrl = 'https://ollama.com/download/OllamaSetup.exe'

    const doDownload = (url) => {
      https.get(url, (res) => {
        if (res.statusCode === 301 || res.statusCode === 302) { doDownload(res.headers.location); return }
        res.pipe(file)
        file.on('finish', () => {
          file.close()
          execFile(tmpPath, ['/S'], (err) => {
            if (err) { resolve({ ok: false, error: err.message }); return }
            spawn('ollama', ['serve'], { detached: true, stdio: 'ignore' }).unref()
            setTimeout(() => resolve({ ok: true }), 4000)
          })
        })
      }).on('error', (e) => resolve({ ok: false, error: e.message }))
    }
    doDownload(downloadUrl)
  })
})

// ── PULL MODEL ────────────────────────────────────────────────────────────────
ipcMain.handle('pull-model', async (event, model) => {
  return new Promise((resolve) => {
    const body = JSON.stringify({ name: model, stream: false })
    const options = {
      hostname: '127.0.0.1', port: 11434, path: '/api/pull', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }
    const req = http.request(options, (res) => {
      let data = ''
      res.on('data', chunk => data += chunk)
      res.on('end', () => resolve({ ok: true }))
    })
    req.on('error', (e) => resolve({ ok: false, error: e.message }))
    req.setTimeout(600000, () => { req.destroy(); resolve({ ok: false, error: 'Timeout' }) })
    req.write(body)
    req.end()
  })
})

// ── ASK OLLAMA ────────────────────────────────────────────────────────────────
ipcMain.handle('ask-ollama', async (event, { model, prompt }) => {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ model: model || 'llama3.2', prompt, stream: false })
    const options = {
      hostname: '127.0.0.1', port: 11434, path: '/api/generate', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }
    const req = http.request(options, (res) => {
      let data = ''
      res.on('data', chunk => data += chunk)
      res.on('end', () => {
        try { resolve({ ok: true, response: JSON.parse(data).response }) }
        catch { reject({ ok: false, error: 'Invalid response' }) }
      })
    })
    req.on('error', (e) => reject({ ok: false, error: e.message }))
    req.setTimeout(120000, () => { req.destroy(); reject({ ok: false, error: 'Timeout — try a smaller model' }) })
    req.write(body)
    req.end()
  })
})

// ── SAVE CHAT ─────────────────────────────────────────────────────────────────
ipcMain.handle('save-chat', async (event, { language, code, lesson, fixedCode }) => {
  try {
    const dir = getSavedChatsDir()
    const now = new Date()
    const dateStr = now.toISOString().replace(/[:.]/g, '-').slice(0, 19)
    const filename = `${language}-${dateStr}.md`
    const filePath = path.join(dir, filename)

    const content = `# AI Code Tutor — Saved Chat
**Language:** ${language}
**Date:** ${now.toLocaleString()}

---

## Your Code

\`\`\`${language.toLowerCase()}
${code}
\`\`\`

---

## Lesson

${lesson}

---

## Fixed Code

\`\`\`${language.toLowerCase()}
${fixedCode}
\`\`\`
`
    fs.writeFileSync(filePath, content, 'utf8')
    return { ok: true, path: filePath }
  } catch (e) {
    return { ok: false, error: e.message }
  }
})

// ── OPEN CHATS FOLDER ─────────────────────────────────────────────────────────
ipcMain.handle('open-chats-folder', async () => {
  const dir = getSavedChatsDir()
  shell.openPath(dir)
  return { ok: true }
})

// ── LIST SAVED CHATS ──────────────────────────────────────────────────────────
ipcMain.handle('list-chats', async () => {
  try {
    const dir = getSavedChatsDir()
    const files = fs.readdirSync(dir)
      .filter(f => f.endsWith('.md'))
      .map(f => {
        const stat = fs.statSync(path.join(dir, f))
        return { name: f, modified: stat.mtime, path: path.join(dir, f) }
      })
      .sort((a, b) => b.modified - a.modified)
      .slice(0, 20)
    return { ok: true, files }
  } catch (e) {
    return { ok: false, files: [] }
  }
})

// ── LOAD CHAT ─────────────────────────────────────────────────────────────────
ipcMain.handle('load-chat', async (event, filePath) => {
  try {
    const content = fs.readFileSync(filePath, 'utf8')
    return { ok: true, content }
  } catch (e) {
    return { ok: false, error: e.message }
  }
})

// ── MISC ──────────────────────────────────────────────────────────────────────
ipcMain.handle('finish-setup', () => {
  markSetupComplete()
  createMainWindow()
  if (setupWindow) setTimeout(() => setupWindow.close(), 500)
})
ipcMain.handle('open-url', (event, url) => { shell.openExternal(url) })
ipcMain.handle('install-update', () => { autoUpdater.quitAndInstall() })

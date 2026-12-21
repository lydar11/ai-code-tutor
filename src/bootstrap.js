// Bootstrap security and reliability fixes around the existing Electron main process.
// The original UI and core app remain unchanged; these handlers replace the less strict
// versions registered by ./main before Electron becomes ready.
const { app, ipcMain, shell } = require('electron')
const fs = require('fs')
const path = require('path')
const http = require('http')
const { resolveSavedChatPath, isAllowedExternalUrl } = require('./safe-paths')

require('./main')

function savedChatsDir() {
  const dir = path.join(app.getPath('documents'), 'AI Code Tutor', 'Saved Chats')
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

function ollamaRequest(method, endpoint, payload = null, timeoutMs = 120000) {
  return new Promise((resolve) => {
    const body = payload === null ? null : JSON.stringify(payload)
    const req = http.request({
      hostname: '127.0.0.1', port: 11434, path: endpoint, method,
      headers: body ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } : {}
    }, (res) => {
      let data = ''
      res.on('data', chunk => {
        data += chunk
        if (data.length > 16 * 1024 * 1024) req.destroy(new Error('Ollama response exceeded the 16 MB safety limit'))
      })
      res.on('end', () => {
        let parsed
        try { parsed = data ? JSON.parse(data) : {} }
        catch { resolve({ ok: false, error: 'Ollama returned invalid JSON' }); return }
        if (res.statusCode < 200 || res.statusCode >= 300) {
          resolve({ ok: false, error: parsed.error || 'Ollama returned HTTP ' + res.statusCode }); return
        }
        resolve({ ok: true, data: parsed })
      })
      res.on('error', error => resolve({ ok: false, error: error.message }))
    })
    req.on('error', error => resolve({ ok: false, error: error.message }))
    req.setTimeout(timeoutMs, () => req.destroy(new Error('Request to Ollama timed out')))
    if (body) req.write(body)
    req.end()
  })
}

function replaceHandler(name, handler) {
  ipcMain.removeHandler(name)
  ipcMain.handle(name, handler)
}

replaceHandler('check-ollama', async () => {
  const result = await ollamaRequest('GET', '/api/tags', null, 5000)
  if (!result.ok) return { ok: false, models: [], error: result.error }
  return { ok: true, models: Array.isArray(result.data.models) ? result.data.models : [] }
})

replaceHandler('pull-model', async (event, model) => {
  if (typeof model !== 'string' || !/^[a-zA-Z0-9._:/-]{1,128}$/.test(model)) return { ok: false, error: 'Invalid model name' }
  const result = await ollamaRequest('POST', '/api/pull', { name: model, stream: false }, 600000)
  if (!result.ok) return result
  if (result.data.status !== 'success') return { ok: false, error: 'Model download did not complete' }
  return { ok: true }
})

replaceHandler('ask-ollama', async (event, options = {}) => {
  options = options && typeof options === 'object' ? options : {}
  const model = options.model || 'llama3.2'
  const prompt = options.prompt
  if (typeof model !== 'string' || !/^[a-zA-Z0-9._:/-]{1,128}$/.test(model)) return { ok: false, error: 'Invalid model name' }
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 1024 * 1024) return { ok: false, error: 'Prompt must contain between 1 character and 1 MB' }
  const result = await ollamaRequest('POST', '/api/generate', { model, prompt, stream: false }, 120000)
  if (!result.ok) return result
  if (typeof result.data.response !== 'string') return { ok: false, error: 'Ollama response did not contain generated text' }
  return { ok: true, response: result.data.response }
})

replaceHandler('save-chat', async (event, data = {}) => {
  try {
    const { language, code, lesson, fixedCode } = data
    if (typeof language !== 'string' || !/^[A-Za-z0-9+#.-]{1,32}$/.test(language)) return { ok: false, error: 'Invalid programming language' }
    for (const [field, value] of Object.entries({ code, lesson, fixedCode })) {
      if (typeof value !== 'string' || value.length > 1024 * 1024) return { ok: false, error: 'Invalid ' + field + ': expected text no larger than 1 MB' }
    }
    const dir = savedChatsDir()
    const now = new Date()
    const filename = language + '-' + now.toISOString().replace(/[:.]/g, '-') + '-' + Date.now() + '.md'
    const filePath = resolveSavedChatPath(dir, filename)
    const fence = String.fromCharCode(96).repeat(3)
    const content = '# AI Code Tutor — Saved Chat\n**Language:** ' + language + '\n**Date:** ' + now.toLocaleString() + '\n\n---\n\n## Your Code\n\n' + fence + language.toLowerCase() + '\n' + code + '\n' + fence + '\n\n---\n\n## Lesson\n\n' + lesson + '\n\n---\n\n## Fixed Code\n\n' + fence + language.toLowerCase() + '\n' + fixedCode + '\n' + fence + '\n'
    fs.writeFileSync(filePath, content, { encoding: 'utf8', flag: 'wx' })
    return { ok: true, name: filename }
  } catch (error) { return { ok: false, error: error.message } }
})

replaceHandler('list-chats', async () => {
  try {
    const dir = savedChatsDir()
    const files = fs.readdirSync(dir).filter(name => name.endsWith('.md')).map(name => {
      const filePath = path.join(dir, name)
      const stat = fs.lstatSync(filePath)
      return { name, modified: stat.mtime, path: filePath }
    }).filter(file => !fs.lstatSync(file.path).isSymbolicLink())
      .sort((a, b) => b.modified - a.modified)
    return { ok: true, files }
  } catch (error) { return { ok: false, files: [], error: error.message } }
})

replaceHandler('load-chat', async (event, requestedPath) => {
  try {
    const dir = path.resolve(savedChatsDir())
    if (typeof requestedPath !== 'string') return { ok: false, error: 'Invalid saved-chat path' }
    const resolved = path.resolve(requestedPath)
    if (path.dirname(resolved) !== dir) return { ok: false, error: 'Saved chat is outside the allowed folder' }
    const filePath = resolveSavedChatPath(dir, path.basename(resolved))
    const stat = fs.lstatSync(filePath)
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 2 * 1024 * 1024) return { ok: false, error: 'Saved chat is invalid or exceeds the 2 MB limit' }
    return { ok: true, content: fs.readFileSync(filePath, 'utf8') }
  } catch (error) { return { ok: false, error: error.message } }
})

replaceHandler('open-url', async (event, value) => {
  if (!isAllowedExternalUrl(value)) return { ok: false, error: 'Only HTTP and HTTPS links can be opened' }
  try { await shell.openExternal(value); return { ok: true } }
  catch (error) { return { ok: false, error: error.message } }
})

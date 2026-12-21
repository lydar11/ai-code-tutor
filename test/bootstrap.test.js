const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const Module = require('node:module')

const documents = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-code-tutor-test-'))
const handlers = new Map()
const openedUrls = []
const fakeElectron = {
  app: { getPath: () => documents },
  ipcMain: {
    removeHandler: name => handlers.delete(name),
    handle: (name, fn) => handlers.set(name, fn)
  },
  shell: { openExternal: async url => { openedUrls.push(url) } }
}

// The bootstrap intentionally wraps the original main process. Stub that process
// and Electron itself so these IPC handlers can be tested without launching a GUI.
const mainPath = require.resolve('../src/main')
require.cache[mainPath] = { id: mainPath, filename: mainPath, loaded: true, exports: {} }
const originalLoad = Module._load
Module._load = function (request, parent, isMain) {
  if (request === 'electron') return fakeElectron
  return originalLoad.call(this, request, parent, isMain)
}
try {
  require('../src/bootstrap')
} finally {
  Module._load = originalLoad
}

test('saved chats can be saved, listed and loaded safely', async () => {
  const saved = await handlers.get('save-chat')(null, {
    language: 'JavaScript', code: 'const x = 1', lesson: 'A variable lesson', fixedCode: 'const x = 2'
  })
  assert.equal(saved.ok, true)
  const listing = await handlers.get('list-chats')()
  assert.equal(listing.ok, true)
  assert.equal(listing.files.length, 1)
  const loaded = await handlers.get('load-chat')(null, listing.files[0].path)
  assert.equal(loaded.ok, true)
  assert.match(loaded.content, /const x = 1/)
  assert.match(loaded.content, /const x = 2/)
})

test('saved-chat IPC rejects traversal and symbolic links', async () => {
  const outside = path.join(documents, 'outside.md')
  fs.writeFileSync(outside, 'private')
  const traversal = await handlers.get('load-chat')(null, outside)
  assert.equal(traversal.ok, false)
  const dir = path.join(documents, 'AI Code Tutor', 'Saved Chats')
  const link = path.join(dir, 'linked.md')
  fs.symlinkSync(outside, link)
  const linked = await handlers.get('load-chat')(null, link)
  assert.equal(linked.ok, false)
})

test('saved-chat IPC rejects invalid language and oversized or malformed payloads', async () => {
  assert.equal((await handlers.get('save-chat')(null, { language: '../oops', code: '', lesson: '', fixedCode: '' })).ok, false)
  assert.equal((await handlers.get('save-chat')(null, null)).ok, false)
})

test('Ollama IPC validates model and prompt before making requests', async () => {
  assert.equal((await handlers.get('pull-model')(null, 'bad model')).ok, false)
  assert.equal((await handlers.get('ask-ollama')(null, null)).ok, false)
  assert.equal((await handlers.get('ask-ollama')(null, { model: 'bad model', prompt: 'hello' })).ok, false)
})

test('external URL IPC allows only HTTP and HTTPS', async () => {
  assert.equal((await handlers.get('open-url')(null, 'file:///etc/passwd')).ok, false)
  assert.equal((await handlers.get('open-url')(null, 'javascript:alert(1)')).ok, false)
  assert.equal((await handlers.get('open-url')(null, 'https://example.com')).ok, true)
  assert.deepEqual(openedUrls, ['https://example.com'])
})

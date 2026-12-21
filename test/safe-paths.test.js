const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { resolveSavedChatPath, isAllowedExternalUrl } = require('../src/safe-paths')
test('resolves a normal saved chat inside the chat directory', () => {
  assert.equal(resolveSavedChatPath('/tmp/chats', 'JavaScript-2026-12-21.md'), path.join('/tmp/chats', 'JavaScript-2026-12-21.md'))
  assert.equal(resolveSavedChatPath('/tmp/chats', 'C++-2026-12-21.md'), path.join('/tmp/chats', 'C++-2026-12-21.md'))
  assert.equal(resolveSavedChatPath('/tmp/chats', 'C#-2026-12-21.md'), path.join('/tmp/chats', 'C#-2026-12-21.md'))
})
test('rejects traversal and absolute paths', () => {
  for (const name of ['../secret.md', '..\\\\secret.md', '/tmp/secret.md', 'C:\\\\secret.md', 'folder/chat.md', 'chat.txt', '', null]) assert.throws(() => resolveSavedChatPath('/tmp/chats', name))
})
test('allows only HTTP and HTTPS external URLs', () => {
  assert.equal(isAllowedExternalUrl('https://example.com'), true)
  assert.equal(isAllowedExternalUrl('http://localhost:3000'), true)
  for (const value of ['file:///etc/passwd', 'javascript:alert(1)', 'data:text/html,x', 'not a URL', null]) assert.equal(isAllowedExternalUrl(value), false)
})

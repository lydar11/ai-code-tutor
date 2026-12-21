const path = require('path')
const CHAT_NAME = /^[A-Za-z0-9][A-Za-z0-9 _.+#-]{0,119}\.md$/i
function resolveSavedChatPath(directory, fileName) {
  if (typeof fileName !== 'string' || !CHAT_NAME.test(fileName) || fileName.includes('/') || fileName.includes('\\')) throw new Error('Invalid saved-chat filename')
  const root = path.resolve(directory)
  const resolved = path.resolve(root, fileName)
  if (path.dirname(resolved) !== root) throw new Error('Saved-chat path is outside the allowed folder')
  return resolved
}
function isAllowedExternalUrl(value) {
  if (typeof value !== 'string') return false
  try { const parsed = new URL(value); return parsed.protocol === 'http:' || parsed.protocol === 'https:' }
  catch { return false }
}
module.exports = { resolveSavedChatPath, isAllowedExternalUrl }

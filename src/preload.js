const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('api', {
  checkOllama: () => ipcRenderer.invoke('check-ollama'),
  askOllama: (opts) => ipcRenderer.invoke('ask-ollama', opts),
  pullModel: (model) => ipcRenderer.invoke('pull-model', model),
  installOllama: () => ipcRenderer.invoke('install-ollama'),
  finishSetup: () => ipcRenderer.invoke('finish-setup'),
  saveChat: (data) => ipcRenderer.invoke('save-chat', data),
  listChats: () => ipcRenderer.invoke('list-chats'),
  loadChat: (path) => ipcRenderer.invoke('load-chat', path),
  openChatsFolder: () => ipcRenderer.invoke('open-chats-folder'),
  openUrl: (url) => ipcRenderer.invoke('open-url', url),
  installUpdate: () => ipcRenderer.invoke('install-update'),
  onUpdateStatus: (cb) => ipcRenderer.on('update-status', (_, data) => cb(data))
})

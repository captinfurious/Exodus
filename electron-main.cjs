const { app, BrowserWindow } = require('electron')
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')

app.commandLine.appendSwitch('no-sandbox')
app.commandLine.appendSwitch('disable-gpu')
app.commandLine.appendSwitch('disable-dev-shm-usage')

const DIST = path.join(__dirname, 'dist')
const PORT = 4199
const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
}

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname)
      let filePath = path.join(DIST, urlPath === '/' ? 'index.html' : urlPath)
      if (!filePath.startsWith(DIST)) {
        res.writeHead(403)
        res.end()
        return
      }
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        if (path.extname(urlPath)) {
          res.writeHead(404)
          res.end('not found')
          return
        }
        filePath = path.join(DIST, 'index.html')
      }
      const ext = path.extname(filePath)
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' })
      fs.createReadStream(filePath).pipe(res)
    })
    server.listen(PORT, '127.0.0.1', () => resolve(server))
  })
}

let win
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) app.quit()

app.on('second-instance', () => {
  if (!win) return
  if (win.isMinimized()) win.restore()
  win.show()
  win.focus()
})

app.whenReady().then(async () => {
  await startServer()
  win = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 980,
    minHeight: 640,
    backgroundColor: '#0e0f11',
    autoHideMenuBar: true,
    title: 'Exodus',
    webPreferences: { contextIsolation: true },
  })
  if (process.env.EXODUS_SMOKE === '1') {
    win.webContents.on('console-message', (_e, _level, message) => console.log('[console]', message))
    win.webContents.on('render-process-gone', (_e, d) => console.log('[gone]', JSON.stringify(d)))
    win.webContents.on('did-finish-load', async () => {
      await new Promise((r) => setTimeout(r, 800))
      const text = await win.webContents.executeJavaScript('document.body.innerText.slice(0, 300)')
      console.log('[smoke] body:', JSON.stringify(text))
      app.quit()
    })
  }
  if (process.env.EXODUS_SMOKE === '2') {
    win.webContents.on('console-message', (_e, _level, message) => console.log('[console]', message))
    win.webContents.on('did-finish-load', async () => {
      const phase = await win.webContents.executeJavaScript('localStorage.getItem("exodus-clone-welcomed")')
      if (!phase) {
        await win.webContents.executeJavaScript('localStorage.setItem("exodus-clone-welcomed","1"); location.reload()')
        return
      }
      await new Promise((r) => setTimeout(r, 800))
      const before = await win.webContents.executeJavaScript('document.body.innerText.slice(0, 600)')
      console.log('[smoke2] portfolio:', JSON.stringify(before))
      await win.webContents.executeJavaScript(`(() => {
        const btn = [...document.querySelectorAll('button')].find(b => /add money/i.test(b.textContent))
        if (btn) btn.click()
      })()`)
      await new Promise((r) => setTimeout(r, 600))
      const modal = await win.webContents.executeJavaScript('(() => { const d = document.querySelector("[role=dialog]"); return d ? d.innerText.slice(0, 500) : "NO_DIALOG" })()')
      console.log('[smoke2] after add-money click:', JSON.stringify(modal))
      app.quit()
    })
  }
  win.loadURL(`http://127.0.0.1:${PORT}/`)
})

app.on('window-all-closed', () => app.quit())

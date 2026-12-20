import { spawn } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { setTimeout as sleep } from 'node:timers/promises'

const page = await readFile(new URL('./index.html', import.meta.url))
const port = 43139
async function ready() {
  try {
    const response = await fetch(`http://127.0.0.1:${port}/`, {
      signal: AbortSignal.timeout(1200), redirect: 'error'
    })
    return response.ok && page.equals(Buffer.from(await response.arrayBuffer()))
  } catch {
    return false
  }
}

// A nonzero exit tells the Windows launcher to open the offline file.
if (!await ready()) {
  const server = spawn(process.execPath, ['serve.mjs', String(port)], {
    cwd: new URL('.', import.meta.url), detached: true, windowsHide: true, stdio: 'ignore'
  })
  server.unref()
  process.exitCode = 1
  for (let attempt = 0; attempt < 10; attempt++) {
    await sleep(200)
    if (await ready()) {
      process.exitCode = 0
      break
    }
    if (server.exitCode !== null) break
  }
}

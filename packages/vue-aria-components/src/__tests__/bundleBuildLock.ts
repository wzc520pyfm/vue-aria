const proc: any = (globalThis as any).process
const fs: any = proc.getBuiltinModule('node:fs')
const os: any = proc.getBuiltinModule('node:os')
const pathMod: any = proc.getBuiltinModule('node:path')
const cryptoMod: any = proc.getBuiltinModule('node:crypto')

const lockDir = pathMod.join(os.tmpdir(), 'vue-aria-bundle-build.lock')
// Fallback only when the owner file is missing/unreadable (e.g. holder crashed
// between mkdir and writing the owner file). Generous so a slow CI build is
// never treated as stale.
const STALE_FALLBACK_MS = 30 * 60 * 1000
const TIMEOUT_MS = 5 * 60 * 1000
const SLEEP_MS = 250

function sleepSync(ms: number) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
}

function ownerFile(dir: string) {
  return pathMod.join(dir, 'owner.json')
}

function readOwner(dir: string): {pid: number, token: string} | null {
  try {
    const raw = fs.readFileSync(ownerFile(dir), 'utf8')
    const data = JSON.parse(raw)
    if (
      data &&
      typeof data.pid === 'number' &&
      Number.isInteger(data.pid) &&
      data.pid > 0 &&
      typeof data.token === 'string' &&
      data.token.length > 0
    ) {
      return {pid: data.pid, token: data.token}
    }
  } catch {
    // missing/unreadable/partial
  }
  return null
}

function isPidAlive(pid: number) {
  try {
    proc.kill(pid, 0)
    return true
  } catch (err: any) {
    // EPERM means the process exists but we lack permission to signal it.
    return err?.code === 'EPERM'
  }
}

function tryRemoveStaleLock(dir: string) {
  const owner = readOwner(dir)
  let reason: 'dead-pid' | 'orphan-old' | null = null

  if (owner) {
    // A lock with a live owner is never stale, even if its mtime is old.
    if (isPidAlive(owner.pid)) return false
    reason = 'dead-pid'
  } else {
    // Owner file missing/unreadable. This can happen in the small window
    // between mkdir and writing the owner file, so only treat as stale when
    // the dir is old enough to rule that out.
    let stat: any
    try {
      stat = fs.statSync(dir)
    } catch {
      return false
    }
    if (Date.now() - stat.mtimeMs <= STALE_FALLBACK_MS) return false
    reason = 'orphan-old'
  }

  // Re-check just before renaming to narrow the race window.
  if (reason === 'dead-pid') {
    const owner2 = readOwner(dir)
    if (!owner2 || owner2.pid !== owner!.pid || owner2.token !== owner!.token || isPidAlive(owner2.pid)) {
      return false
    }
  } else {
    const owner2 = readOwner(dir)
    if (owner2) return false
    try {
      const stat2 = fs.statSync(dir)
      if (Date.now() - stat2.mtimeMs <= STALE_FALLBACK_MS) return false
    } catch {
      return false
    }
  }

  const staleName =
    dir +
    '.stale.' +
    String(proc.pid) +
    '.' +
    String(Date.now()) +
    '.' +
    Math.random().toString(16).slice(2)

  try {
    fs.renameSync(dir, staleName)
  } catch {
    // Another waiter/process moved it or it was released.
    return false
  }

  // Verify the renamed dir is still the same stale lock before deleting it.
  if (reason === 'dead-pid') {
    const movedOwner = readOwner(staleName)
    if (!movedOwner || movedOwner.pid !== owner!.pid || movedOwner.token !== owner!.token) {
      // We renamed a different (likely live) lock. Try to restore it.
      try {
        fs.renameSync(staleName, dir)
      } catch {
        // Restore failed (e.g. another lock now exists at dir). Do not delete:
        // staleName may contain a live lock.
      }
      return false
    }
  } else {
    const movedOwner = readOwner(staleName)
    if (movedOwner) {
      // An owner file appeared; this is not the orphan we thought.
      try {
        fs.renameSync(staleName, dir)
      } catch {
        // Do not delete: may contain a live lock.
      }
      return false
    }
  }

  try {
    fs.rmSync(staleName, {recursive: true, force: true})
  } catch {
    // best effort
  }
  return true
}

export function acquireBundleBuildLock(): () => void {
  const start = Date.now()
  const token = String(proc.pid) + '-' + cryptoMod.randomUUID()

  while (true) {
    try {
      fs.mkdirSync(lockDir)
      try {
        fs.writeFileSync(ownerFile(lockDir), JSON.stringify({pid: proc.pid, token}))
      } catch (writeErr) {
        // We created the dir but couldn't record ownership; remove our own lock
        // so we don't leave an orphan that blocks others until fallback age.
        try {
          fs.rmSync(lockDir, {recursive: true, force: true})
        } catch {}
        throw writeErr
      }
      break
    } catch (err: any) {
      if (err?.code !== 'EEXIST') throw err
      try {
        tryRemoveStaleLock(lockDir)
      } catch {
        // Lock may have changed between checks; retry.
      }
      if (Date.now() - start > TIMEOUT_MS) {
        throw new Error(`Timed out waiting for bundle build lock at ${lockDir}`)
      }
      sleepSync(SLEEP_MS)
    }
  }

  let released = false
  const release = () => {
    if (released) return
    released = true
    try {
      const current = readOwner(lockDir)
      if (current && current.token === token) {
        fs.rmSync(lockDir, {recursive: true, force: true})
      }
    } catch {
      // best effort
    }
  }

  proc.on('exit', release)
  return () => {
    proc.off('exit', release)
    release()
  }
}

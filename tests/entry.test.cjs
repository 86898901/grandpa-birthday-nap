const test = require('node:test')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { mkdtempSync, readFileSync, rmSync, existsSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')

test('renderer writes a 1024 by 1024 PNG in OUTPUT_DIR', t => {
  const dir = mkdtempSync(join(tmpdir(), 'birthday-nap-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  execFileSync(process.execPath, [join(__dirname, '..', 'main.ts')], {
    stdio: 'inherit',
    env: { ...process.env, OUTPUT_DIR: dir }
  })
  const file = join(dir, 'entry.png')
  assert.ok(existsSync(file))
  const png = readFileSync(file)
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  assert.equal(png.toString('ascii', 12, 16), 'IHDR')
  assert.equal(png.readUInt32BE(16), 1024)
  assert.equal(png.readUInt32BE(20), 1024)
  assert.ok(png.length > 20 * 1024)
})

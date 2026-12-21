import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = file => readFileSync(new URL('../config/generated/' + file, import.meta.url))

function python(...args) {
  const result = spawnSync(process.env.PYTHON || 'python', ['-B', '-X', 'utf8', ...args], {
    cwd: root, encoding: 'utf8'
  })
  if (result.error) throw result.error
  assert.equal(result.status, 0, result.stdout + result.stderr)
}

test('配置产物与全部源表一致，清单、排序、记录数、哈希可独立复核', () => {
  python('tools/config/export.py', '--check')
  const schema = JSON.parse(readFileSync(new URL('../config/schema/tables.json', import.meta.url)))
  const {schemaVersion, contentVersion, tables} = JSON.parse(read('manifest.json'))
  assert.equal(schemaVersion, schema.schemaVersion)
  assert.deepEqual(Object.keys(tables).sort(), Object.keys(schema.tables).sort())
  for (const [key, {file, rowCount, sha256}] of Object.entries(tables)) {
    assert.equal(file, key + '.json')
    const bytes = read(file), rows = JSON.parse(bytes)
    assert.equal(rows.length, rowCount)
    assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256)
    const fields = Object.entries(schema.tables[key].fields)
      .filter(([,type]) => type !== 'comment').map(([field]) => field)
    for (const [i, row] of rows.entries()) {
      assert.deepEqual(Object.keys(row), fields)
      assert.ok(i === 0 || rows[i-1].id < row.id)
    }
  }
  assert.equal(createHash('sha256').update(JSON.stringify([schemaVersion, tables], null, 2) + '\n').digest('hex'), contentVersion)
})

test('导表错误定位、跨表约束、重排和整批发布失败回滚', () => {
  python('tools/config/test_export.py')
})

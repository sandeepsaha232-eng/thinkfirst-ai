import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'

const result = spawnSync(process.execPath, ['--test', '--test-reporter=tap', 'tests/tutor.test.mjs'], { encoding: 'utf-8' })
process.stdout.write(result.stdout ?? '')
process.stderr.write(result.stderr ?? '')
if (result.status !== 0) process.exit(result.status || 1)
const passed = result.stdout.match(/^# pass (\d+)$/mu)?.[1]
const total = result.stdout.match(/^# tests (\d+)$/mu)?.[1]
if (!passed || !total || passed !== total || total === '0') {
  throw new Error('The build could not verify a complete passing test run')
}
const require = createRequire(import.meta.url)
const build = spawnSync(process.execPath, [require.resolve('next/dist/bin/next'), 'build'], {
  env: { ...process.env, THINKFIRST_PUBLIC_BUILD: '1', THINKFIRST_BUILD_TESTS: passed + '/' + total },
  stdio: 'inherit',
})
process.exit(build.status ?? 1)

import path from 'path'
import { execFileSync } from 'child_process'
import { pathToFileURL } from 'url'
import fs from 'fs-extra'
import { describe, expect, it } from 'vitest'

const distEntry = path.resolve('dist/index.js')
const distPlopfile = path.resolve('dist/plopfile.js')

describe.skipIf(!fs.existsSync(distEntry))('CLI entry', () => {
    it('输出当前版本号', () => {
        const pkg = fs.readJSONSync(path.resolve('package.json')) as { version: string }
        const output = execFileSync(process.execPath, [distEntry, '--version'], { encoding: 'utf8' }).trim()
        expect(output).toBe(pkg.version)
    })

    it('展示 create 与 ai-update 命令', () => {
        const output = execFileSync(process.execPath, [distEntry, '--help'], { encoding: 'utf8' })
        expect(output).toContain('create')
        expect(output).toContain('ai-update')
    })

    it('构建后的 plopfile 为 ESM 默认导出', async () => {
        const mod = await import(pathToFileURL(distPlopfile).href) as { default?: unknown }
        expect(typeof mod.default).toBe('function')
    })
})

import os from 'os'
import path from 'path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import fs from 'fs-extra'
import { copyL0Files } from '@/utils/ai-l0-files'

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-l0-files-test-'))

afterEach(async () => {
    await fs.emptyDir(tempRoot)
})

describe('copyL0Files', () => {
    it('should seed standards skeleton into docs/standards', async () => {
        const sourceDir = path.join(tempRoot, 'assets-files-copy')
        const projectPath = path.join(tempRoot, 'project-files-copy')
        await fs.ensureDir(path.join(sourceDir, 'standards'))
        await fs.writeFile(path.join(sourceDir, 'standards/gates.md'), '# gates')
        await fs.writeFile(path.join(sourceDir, 'standards/roles.md'), '# roles')

        const copied = await copyL0Files(sourceDir, projectPath, ['standards/gates.md'])

        expect(copied).toEqual(['docs/standards/gates.md'])
        expect(await fs.readFile(path.join(projectPath, 'docs/standards/gates.md'), 'utf8')).toBe('# gates')
        expect(await fs.pathExists(path.join(projectPath, 'standards/gates.md'))).toBe(false)
    })

    it('should not overwrite project-owned files', async () => {
        const sourceDir = path.join(tempRoot, 'assets-files-existing')
        const projectPath = path.join(tempRoot, 'project-files-existing')
        await fs.ensureDir(path.join(sourceDir, 'standards'))
        await fs.writeFile(path.join(sourceDir, 'standards/gates.md'), 'upstream')
        await fs.ensureDir(path.join(projectPath, 'docs/standards'))
        await fs.writeFile(path.join(projectPath, 'docs/standards/gates.md'), 'project content')

        const copied = await copyL0Files(sourceDir, projectPath, ['standards/gates.md'])

        expect(copied).toEqual([])
        expect(await fs.readFile(path.join(projectPath, 'docs/standards/gates.md'), 'utf8')).toBe('project content')
    })

    it('should seed a standards directory recursively', async () => {
        const sourceDir = path.join(tempRoot, 'assets-files-dir')
        const projectPath = path.join(tempRoot, 'project-files-dir')
        await fs.ensureDir(path.join(sourceDir, 'standards'))
        await fs.writeFile(path.join(sourceDir, 'standards/gates.md'), '# gates')
        await fs.writeFile(path.join(sourceDir, 'standards/authority.md'), '# authority')

        const copied = await copyL0Files(sourceDir, projectPath, ['standards'])

        expect(copied.sort()).toEqual([
            'docs/standards/authority.md',
            'docs/standards/gates.md',
        ])
    })

    it('should keep non-standards files at their relative path', async () => {
        const sourceDir = path.join(tempRoot, 'assets-files-other')
        const projectPath = path.join(tempRoot, 'project-files-other')
        await fs.ensureDir(path.join(sourceDir, 'docs'))
        await fs.writeFile(path.join(sourceDir, 'docs/reference.md'), '# reference')

        const copied = await copyL0Files(sourceDir, projectPath, ['docs/reference.md'])

        expect(copied).toEqual(['docs/reference.md'])
        expect(await fs.pathExists(path.join(projectPath, 'docs/reference.md'))).toBe(true)
    })

    it('should skip consumed AGENTS template inputs', async () => {
        const sourceDir = path.join(tempRoot, 'assets-files-consumed')
        const projectPath = path.join(tempRoot, 'project-files-consumed')
        await fs.ensureDir(path.join(sourceDir, 'global'))
        await fs.writeFile(path.join(sourceDir, 'global/AGENTS.template.md'), '# template')
        await fs.writeFile(path.join(sourceDir, 'global/AGENTS.md'), '# global')

        const copied = await copyL0Files(sourceDir, projectPath, ['global/AGENTS.template.md', 'global/AGENTS.md'])

        expect(copied).toEqual([])
        expect(await fs.pathExists(path.join(projectPath, 'global'))).toBe(false)
    })

    it('should warn and skip missing files', async () => {
        const sourceDir = path.join(tempRoot, 'assets-files-missing')
        const projectPath = path.join(tempRoot, 'project-files-missing')
        await fs.ensureDir(sourceDir)
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => { /* noop */ })

        const copied = await copyL0Files(sourceDir, projectPath, ['standards/missing.md'])

        expect(copied).toEqual([])
        expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('standards/missing.md'))
        warnSpy.mockRestore()
    })
})

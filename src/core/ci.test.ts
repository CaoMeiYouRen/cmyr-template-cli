import os from 'os'
import path from 'path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import fs from 'fs-extra'
import { initGithubWorkflows } from './ci'
import type { InitAnswers } from '@/types/interfaces'

const mocks = vi.hoisted(() => ({
    copyFilesFromTemplates: vi.fn(),
}))

// 源码态下模板相对路径指向 src/templates，仅 mock 复制步骤，删除逻辑仍使用真实文件系统验证
vi.mock('@/utils/files', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/utils/files')>()
    return {
        ...actual,
        copyFilesFromTemplates: mocks.copyFilesFromTemplates,
    }
})

describe('initGithubWorkflows', () => {
    const tempDirs: string[] = []

    afterEach(async () => {
        mocks.copyFilesFromTemplates.mockReset()
        await Promise.all(tempDirs.splice(0).map((dir) => fs.remove(dir)))
    })

    const createTempProject = async () => {
        const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'github-workflows-test-'))
        tempDirs.push(dir)
        return dir
    }

    it('removes TODO to Issue workflow inherited from remote template', async () => {
        const projectPath = await createTempProject()
        const todoPath = path.join(projectPath, '.github/workflows/todo.yml')
        await fs.outputFile(todoPath, 'name: Run TODO to Issue\n')

        await initGithubWorkflows(projectPath, { isInitSemanticRelease: true } as InitAnswers)

        expect(await fs.pathExists(todoPath)).toBe(false)
        expect(mocks.copyFilesFromTemplates).toHaveBeenCalledWith(projectPath, [
            '.github/workflows/test.yml',
            '.github/workflows/release.yml',
        ])
    })

    it('removes release workflow when semantic release disabled', async () => {
        const projectPath = await createTempProject()
        const releasePath = path.join(projectPath, '.github/workflows/release.yml')
        const todoPath = path.join(projectPath, '.github/workflows/todo.yml')
        await fs.outputFile(releasePath, 'name: Release\n')
        await fs.outputFile(todoPath, 'name: Run TODO to Issue\n')

        await initGithubWorkflows(projectPath, { isInitSemanticRelease: false } as InitAnswers)

        expect(await fs.pathExists(todoPath)).toBe(false)
        expect(await fs.pathExists(releasePath)).toBe(false)
        expect(mocks.copyFilesFromTemplates).toHaveBeenCalledWith(projectPath, [
            '.github/workflows/test.yml',
        ])
    })
})

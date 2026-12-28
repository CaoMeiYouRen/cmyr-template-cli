import path from 'path'
import nodeFs from 'fs'
import { describe, expect, it, vi, beforeEach } from 'vitest'

vi.mock('fs-extra', () => ({
    default: {
        pathExists: vi.fn().mockResolvedValue(false) as any,
        remove: vi.fn(),
        copyFile: vi.fn(),
        ensureDir: vi.fn(),
    },
}))

vi.mock('ora', () => ({
    default: vi.fn(() => ({
        start: vi.fn().mockReturnThis(),
        succeed: vi.fn(),
        fail: vi.fn(),
    })),
}))

import fs from 'fs-extra'
import { getCurrentDir } from './path'
import { copyFilesFromTemplates, copyTemplateFile, removeFiles } from './files'

const fsMock = vi.mocked(fs as unknown as { pathExists: ReturnType<typeof vi.fn>, remove: ReturnType<typeof vi.fn>, copyFile: ReturnType<typeof vi.fn>, ensureDir: ReturnType<typeof vi.fn> }, true)

describe('copyFilesFromTemplates', () => {
    const projectPath = '/project'
    const templateFile = 'README.md'
    const templatePath = path.join(getCurrentDir(import.meta.url), '../templates/', templateFile)

    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('copies files and removes existing ones when not lazy', async () => {
        fsMock.pathExists.mockResolvedValueOnce(true)
        fsMock.remove.mockResolvedValueOnce(undefined)
        fsMock.copyFile.mockResolvedValueOnce(undefined)
        const result = await copyFilesFromTemplates(projectPath, [templateFile])
        expect(fsMock.remove).toHaveBeenCalledWith(path.join(projectPath, templateFile))
        expect(fsMock.copyFile).toHaveBeenCalledWith(templatePath, path.join(projectPath, templateFile))
        expect(result).toBe(true)
    })

    it('skips removing when lazy and target exists', async () => {
        fsMock.pathExists.mockResolvedValueOnce(true)
        const result = await copyFilesFromTemplates(projectPath, [templateFile], true)
        expect(fsMock.remove).not.toHaveBeenCalled()
        expect(fsMock.copyFile).not.toHaveBeenCalled()
        expect(result).toBe(true)
    })

    it('propagates errors and marks failure', async () => {
        fsMock.pathExists.mockResolvedValueOnce(false)
        fsMock.copyFile.mockRejectedValueOnce(new Error('fail'))
        await expect(copyFilesFromTemplates(projectPath, [templateFile])).rejects.toThrow('fail')
    })
})

describe('removeFiles', () => {
    const projectPath = '/project'

    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('removes existing files', async () => {
        fsMock.pathExists.mockResolvedValueOnce(true)
        fsMock.remove.mockResolvedValueOnce(undefined)
        const result = await removeFiles(projectPath, ['README.md'])
        expect(fsMock.remove).toHaveBeenCalledWith(path.join(projectPath, 'README.md'))
        expect(result).toBe(true)
    })

    it('skips non-existing files without error', async () => {
        fsMock.pathExists.mockResolvedValueOnce(false)
        const result = await removeFiles(projectPath, ['README.md'])
        expect(fsMock.remove).not.toHaveBeenCalled()
        expect(result).toBe(true)
    })

    it('propagates errors when removal fails', async () => {
        fsMock.pathExists.mockResolvedValueOnce(true)
        fsMock.remove.mockRejectedValueOnce(new Error('fail'))
        await expect(removeFiles(projectPath, ['README.md'])).rejects.toThrow('fail')
    })
})


describe('copyTemplateFile', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('复制指定模板文件到目标文件名', async () => {
        await copyTemplateFile('/project', 'npmrc', '.npmrc')
        expect(fsMock.ensureDir).toHaveBeenCalledWith('/project')
        expect(fsMock.copyFile).toHaveBeenCalledWith(
            path.join(getCurrentDir(import.meta.url), '../templates/', 'npmrc'),
            path.join('/project', '.npmrc'),
        )
    })
})


describe('templates/npmrc 打包守卫', () => {
    it('模板文件命名为 npmrc 且不存在会被 npm pack 排除的 .npmrc', () => {
        const templatesDir = path.resolve('templates')
        expect(nodeFs.existsSync(path.join(templatesDir, 'npmrc'))).toBe(true)
        expect(nodeFs.existsSync(path.join(templatesDir, '.npmrc'))).toBe(false)
    })
})

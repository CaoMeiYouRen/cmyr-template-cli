import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
    readPackageJson: vi.fn(),
    updatePackageJson: vi.fn(),
    removeFiles: vi.fn(),
    pathExists: vi.fn(),
    writeFile: vi.fn(),
}))

vi.mock('@/utils/package-json', () => ({
    readPackageJson: mocks.readPackageJson,
    updatePackageJson: mocks.updatePackageJson,
}))

vi.mock('@/utils/files', () => ({
    removeFiles: mocks.removeFiles,
    copyFilesFromTemplates: vi.fn(),
}))

vi.mock('fs-extra', () => ({
    default: {
        pathExists: mocks.pathExists,
        writeFile: mocks.writeFile,
    },
}))

vi.mock('ora', () => ({
    default: () => ({
        start: vi.fn().mockReturnThis(),
        succeed: vi.fn(),
        fail: vi.fn(),
    }),
}))

import { initEslint } from './tooling'
import type { InitAnswers } from '@/types/interfaces'

describe('initEslint', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        mocks.readPackageJson.mockResolvedValue({ devDependencies: {} })
        mocks.pathExists.mockResolvedValue(false)
        mocks.writeFile.mockResolvedValue(undefined)
        mocks.updatePackageJson.mockImplementation(async (_projectPath, patch) => patch)
    })

    const getWrittenConfig = () => mocks.writeFile.mock.calls[0][1] as string

    it('为 TypeScript 项目写入兼容的 ESLint 10 与 eslint-config-cmyr 3', async () => {
        await initEslint('/project', { template: 'ts-template' } as InitAnswers)
        expect(mocks.updatePackageJson).toHaveBeenCalledWith('/project', expect.objectContaining({
            devDependencies: expect.objectContaining({
                eslint: '^10.17.0',
                'eslint-config-cmyr': '^3.0.0',
            }),
        }))
        expect(getWrittenConfig()).toContain('from \'eslint-config-cmyr\'')
    })

    it('为 Vue 项目注入 eslint-plugin-vue 10 与 vue 入口', async () => {
        await initEslint('/project', { template: 'vite-latest-template' } as InitAnswers)
        expect(mocks.updatePackageJson).toHaveBeenCalledWith('/project', expect.objectContaining({
            devDependencies: expect.objectContaining({
                'eslint-plugin-vue': '^10.14.0',
                'eslint-config-cmyr': '^3.0.0',
            }),
        }))
        expect(getWrittenConfig()).toContain('eslint-config-cmyr/vue')
    })

    it('为 React 项目注入 @eslint-react/eslint-plugin 并移除旧 eslint-plugin-react', async () => {
        await initEslint('/project', { template: 'react-vite-template' } as InitAnswers)
        expect(mocks.updatePackageJson).toHaveBeenCalledWith('/project', expect.objectContaining({
            devDependencies: expect.objectContaining({
                '@eslint-react/eslint-plugin': '^5.30.9',
                'eslint-plugin-react': undefined,
                'eslint-config-cmyr': '^3.0.0',
            }),
        }))
        expect(getWrittenConfig()).toContain('eslint-config-cmyr/react')
    })
})

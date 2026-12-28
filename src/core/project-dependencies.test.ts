import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
    readPackageJson: vi.fn(),
    updatePackageJson: vi.fn(),
    asyncExec: vi.fn(),
}))

vi.mock('@/utils/package-json', () => ({
    readPackageJson: mocks.readPackageJson,
    updatePackageJson: mocks.updatePackageJson,
}))

vi.mock('@/utils/exec', () => ({
    asyncExec: mocks.asyncExec,
}))

vi.mock('ora', () => ({
    default: () => ({
        start: vi.fn().mockReturnThis(),
        succeed: vi.fn(),
        fail: vi.fn(),
    }),
}))

import { initCommonDependencies } from './project'
import type { InitAnswers } from '@/types/interfaces'

describe('initCommonDependencies', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        mocks.readPackageJson.mockResolvedValue({ dependencies: {}, devDependencies: {} })
        mocks.updatePackageJson.mockImplementation(async (_projectPath, patch) => patch)
    })

    it('按受控版本表写入依赖与 @types 版本而不是查询 npm', async () => {
        await initCommonDependencies('/project', {
            template: 'ts-template',
            commonDependencies: ['fs-extra', 'push-all-in-one'],
        } as InitAnswers)

        expect(mocks.asyncExec).not.toHaveBeenCalled()
        expect(mocks.updatePackageJson).toHaveBeenCalledWith('/project', expect.objectContaining({
            dependencies: expect.objectContaining({
                'fs-extra': '^11.4.1',
                'push-all-in-one': '~4.6.1',
            }),
            devDependencies: expect.objectContaining({
                '@types/fs-extra': '^11.0.4',
            }),
        }))
    })

    it('按 Vue 版本选择注入版本', async () => {
        await initCommonDependencies('/project', {
            template: 'vite-latest-template',
            commonDependencies: ['@vueuse/core'],
        } as InitAnswers)

        expect(mocks.updatePackageJson).toHaveBeenCalledWith('/project', expect.objectContaining({
            dependencies: { '@vueuse/core': '^15.1.0' },
        }))
    })
})

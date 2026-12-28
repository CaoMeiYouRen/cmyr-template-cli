import { describe, expect, it, vi } from 'vitest'
import plopfile from './plopfile'

describe('plopfile', () => {
    it('注册 create 生成器与 initProject action', () => {
        const setActionType = vi.fn()
        const setGenerator = vi.fn()
        plopfile({ setActionType, setGenerator } as never)

        expect(setActionType).toHaveBeenCalledWith('initProject', expect.any(Function))
        expect(setGenerator).toHaveBeenCalledWith('create', expect.objectContaining({
            description: '草梅项目创建器',
        }))
        const generator = setGenerator.mock.calls[0][1] as {
            prompts: unknown
            actions: () => Array<{ type: string }>
        }
        expect(generator.prompts).toBeTypeOf('function')
        expect(generator.actions).toBeTypeOf('function')
        expect(generator.actions()).toEqual([{ type: 'initProject' }])
    })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => {
    const active = new Set<Record<string, unknown>>()
    const events: Array<[string, string | undefined]> = []
    const state = { concurrent: 0 }
    const created: Array<Record<string, unknown>> = []
    const factory = vi.fn((options?: string | { text?: string }) => {
        const text = typeof options === 'string' ? options : options?.text
        const raw: Record<string, unknown> = {
            text,
            start: vi.fn((nextText?: string) => {
                if (nextText !== undefined) {
                    raw.text = nextText
                }
                if (active.size > 0) {
                    state.concurrent++
                }
                active.add(raw)
                events.push(['start', raw.text as string | undefined])
                return raw
            }),
            succeed: vi.fn((message?: string) => {
                active.delete(raw)
                events.push(['succeed', message ?? raw.text as string | undefined])
                return raw
            }),
            fail: vi.fn((message?: string) => {
                active.delete(raw)
                events.push(['fail', message ?? raw.text as string | undefined])
                return raw
            }),
            stop: vi.fn(() => {
                active.delete(raw)
                events.push(['stop', raw.text as string | undefined])
                return raw
            }),
            stopAndPersist: vi.fn((persistOptions?: { text?: string }) => {
                active.delete(raw)
                events.push(['stopAndPersist', persistOptions?.text ?? raw.text as string | undefined])
                return raw
            }),
        }
        created.push(raw)
        return raw
    })
    return { active, events, state, created, factory }
})

vi.mock('ora', () => ({
    default: mocks.factory,
}))

import spinner from './spinner'

describe('spinner manager', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        mocks.active.clear()
        mocks.events.length = 0
        mocks.state.concurrent = 0
        mocks.created.length = 0
    })

    it('嵌套启动时暂停外层、内层结束后恢复外层，不出现并发活动 spinner', () => {
        const outer = spinner('outer').start()
        const inner = spinner('inner').start()

        expect(mocks.active.size).toBe(1)
        expect(mocks.events).toEqual([
            ['start', 'outer'],
            ['stop', 'outer'],
            ['start', 'inner'],
        ])

        inner.succeed('inner done')
        outer.succeed('outer done')

        expect(mocks.state.concurrent).toBe(0)
        expect(mocks.events).toEqual([
            ['start', 'outer'],
            ['stop', 'outer'],
            ['start', 'inner'],
            ['succeed', 'inner done'],
            ['start', 'outer'],
            ['succeed', 'outer done'],
        ])
        expect(mocks.active.size).toBe(0)
    })

    it('处理多层嵌套与失败/停止，保持原始文本与消息', () => {
        const a = spinner('a').start()
        const b = spinner('b').start()
        const c = spinner('c').start()
        c.fail('c failed')
        b.succeed('b done')
        a.stop()

        expect(mocks.state.concurrent).toBe(0)
        expect(mocks.events).toEqual([
            ['start', 'a'],
            ['stop', 'a'],
            ['start', 'b'],
            ['stop', 'b'],
            ['start', 'c'],
            ['fail', 'c failed'],
            ['start', 'b'],
            ['succeed', 'b done'],
            ['start', 'a'],
            ['stop', 'a'],
        ])
        expect(mocks.active.size).toBe(0)
    })

    it('支持 stopAndPersist 并恢复外层 spinner', () => {
        const outer = spinner('outer').start()
        const inner = spinner('inner').start()
        inner.stopAndPersist({ text: 'inner skipped' })
        outer.succeed('outer done')

        expect(mocks.events).toEqual([
            ['start', 'outer'],
            ['stop', 'outer'],
            ['start', 'inner'],
            ['stopAndPersist', 'inner skipped'],
            ['start', 'outer'],
            ['succeed', 'outer done'],
        ])
        expect(mocks.state.concurrent).toBe(0)
    })

    it('mock 缺少 stop 时仍能暂停外层并恢复，且支持 stop 后重启', () => {
        const noStopRaw = {
            text: 'first',
            start: vi.fn().mockReturnThis(),
            succeed: vi.fn(),
            fail: vi.fn(),
            stopAndPersist: vi.fn(),
        }
        mocks.factory.mockReturnValueOnce(noStopRaw as unknown as ReturnType<typeof mocks.factory>)
        const first = spinner('first').start()
        const second = spinner('second').start()
        second.succeed('second done')
        first.succeed('first done')
        expect(noStopRaw.start).toHaveBeenCalled()
        expect(noStopRaw.succeed).toHaveBeenCalledWith('first done')
        expect(mocks.state.concurrent).toBe(0)

        const restartable = spinner('restart')
        restartable.start().stop()
        mocks.active.clear()
        mocks.events.length = 0
        restartable.start().succeed('restarted')
        expect(mocks.events).toEqual([
            ['start', 'restart'],
            ['succeed', 'restarted'],
        ])
    })

    it('支持 text 读写', () => {
        const instance = spinner('before')
        expect(instance.text).toBe('before')
        instance.text = 'after'
        expect(instance.text).toBe('after')
    })

    it('连续独立 spinner 正常执行且无并发活动', () => {
        spinner('one').start().succeed('one done')
        spinner('two').start().fail('two failed')
        expect(mocks.events).toEqual([
            ['start', 'one'],
            ['succeed', 'one done'],
            ['start', 'two'],
            ['fail', 'two failed'],
        ])
        expect(mocks.state.concurrent).toBe(0)
        expect(mocks.active.size).toBe(0)
    })
})

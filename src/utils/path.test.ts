import path from 'path'
import { fileURLToPath } from 'url'
import { describe, expect, it } from 'vitest'
import { getCurrentDir } from './path'

describe('getCurrentDir', () => {
    it('返回当前模块所在目录', () => {
        expect(getCurrentDir(import.meta.url)).toBe(path.dirname(fileURLToPath(import.meta.url)))
    })
})

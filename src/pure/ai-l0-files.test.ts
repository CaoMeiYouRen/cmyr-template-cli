import { describe, expect, it } from 'vitest'
import { resolveL0FileTarget } from '@/pure/ai-l0-files'

describe('resolveL0FileTarget', () => {
    it('should map standards files to docs/standards', () => {
        expect(resolveL0FileTarget('standards/gates.md')).toBe('docs/standards/gates.md')
        expect(resolveL0FileTarget('standards')).toBe('docs/standards')
        expect(resolveL0FileTarget('./standards/intake.md')).toBe('docs/standards/intake.md')
    })

    it('should keep other files at their repository relative path', () => {
        expect(resolveL0FileTarget('docs/reference.md')).toBe('docs/reference.md')
    })

    it('should normalize windows separators', () => {
        expect(resolveL0FileTarget('standards\\gates.md')).toBe('docs/standards/gates.md')
    })

    it('should skip files consumed as AGENTS.md template input', () => {
        expect(resolveL0FileTarget('global/AGENTS.template.md')).toBeNull()
        expect(resolveL0FileTarget('global/AGENTS.md')).toBeNull()
    })

    it('should reject path traversal and absolute paths', () => {
        expect(resolveL0FileTarget('../outside.md')).toBeNull()
        expect(resolveL0FileTarget('/etc/passwd')).toBeNull()
        expect(resolveL0FileTarget('C:/Windows/system.ini')).toBeNull()
        expect(resolveL0FileTarget('standards/../../outside.md')).toBeNull()
    })
})

import { describe, expect, it } from 'vitest'
import { TEMPLATES_META_LIST } from './constants'

describe('TEMPLATES_META_LIST', () => {
    const names = TEMPLATES_META_LIST.map((template) => template.name)

    it('包含保留的启用模板', () => {
        const retainedTemplates = [
            'vite-latest-template',
            'tauri-template',
            'electron-vite-template',
            'nuxt-latest-template',
            'uni-vite2-template',
            'react-vite-template',
            'ts-template',
            'express-template',
            'nest-template',
            'hono-template',
            'tsdown-template',
            'github-action-template',
            'python-flask-template',
            'go-gin-template',
            'spring-boot-latest-template',
        ]
        expect(names).toEqual(expect.arrayContaining(retainedTemplates))
        expect(names).toHaveLength(retainedTemplates.length)
    })

    it('不包含已淘汰模板', () => {
        const removedTemplates = [
            'react-template',
            'rollup-template',
            'uni-template',
            'tsup-template',
            'spring-boot-template',
            'spring-boot-v3-template',
            'vite2-vue2-template',
        ]
        for (const name of removedTemplates) {
            expect(names).not.toContain(name)
        }
    })

    it('低维护模板仍保持可选', () => {
        const lowMaintenanceTemplates = [
            'ts-template',
            'express-template',
            'github-action-template',
            'uni-vite2-template',
        ]
        expect(names).toEqual(expect.arrayContaining(lowMaintenanceTemplates))
    })

    it('模板名称不重复', () => {
        expect(new Set(names).size).toBe(names.length)
    })
})

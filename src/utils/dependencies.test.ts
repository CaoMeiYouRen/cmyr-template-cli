import { describe, expect, it } from 'vitest'
import { COMMON_DEPENDENCIES, NODE_DEPENDENCIES, resolveInjectedDependencyVersion, VUE2_DEPENDENCIES, VUE3_DEPENDENCIES } from './dependencies'

describe('resolveInjectedDependencyVersion', () => {
    it('返回通用与 Node 依赖的受控版本', () => {
        expect(resolveInjectedDependencyVersion('fs-extra', { runtime: 'nodejs' })).toBe(COMMON_DEPENDENCIES.dependencies['fs-extra'])
        expect(resolveInjectedDependencyVersion('@types/fs-extra', { runtime: 'nodejs' })).toBe(COMMON_DEPENDENCIES.devDependencies['@types/fs-extra'])
        expect(resolveInjectedDependencyVersion('tsx', { runtime: 'nodejs' })).toBe(NODE_DEPENDENCIES.devDependencies.tsx)
    })

    it('按 Vue 版本选择对应依赖版本', () => {
        expect(resolveInjectedDependencyVersion('@vueuse/core', { runtime: 'browser', vueVersion: 2 })).toBe(VUE2_DEPENDENCIES.dependencies['@vueuse/core'])
        expect(resolveInjectedDependencyVersion('@vueuse/core', { runtime: 'browser', vueVersion: 3 })).toBe(VUE3_DEPENDENCIES.dependencies['@vueuse/core'])
        expect(resolveInjectedDependencyVersion('vuetify', { runtime: 'browser', vueVersion: 2 })).toBe(VUE2_DEPENDENCIES.dependencies.vuetify)
        expect(resolveInjectedDependencyVersion('vuetify', { runtime: 'browser', vueVersion: 3 })).toBe(VUE3_DEPENDENCIES.dependencies.vuetify)
    })

    it('对未知依赖返回 undefined', () => {
        expect(resolveInjectedDependencyVersion('unknown-package', { runtime: 'nodejs' })).toBeUndefined()
    })

    it('push-all-in-one 锁定在兼容 Node >=20 的 4.6.x 范围', () => {
        expect(resolveInjectedDependencyVersion('push-all-in-one', { runtime: 'nodejs' })).toBe('~4.6.1')
    })
})

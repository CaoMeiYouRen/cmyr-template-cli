import fs from 'fs'
import path from 'path'
import { describe, expect, it } from 'vitest'
import { adjustDependabotConfig, adjustMergifyConfig, buildWorkflowPlan, shouldRemoveDependabot, DependabotConfig, MergifyConfig } from './ci'
import { IPackage } from '@/types/interfaces'
import { getCurrentDir } from '@/utils/path'

describe('buildWorkflowPlan', () => {
    it('includes release workflow when semantic release enabled', () => {
        const plan = buildWorkflowPlan({ isInitSemanticRelease: true })
        expect(plan.filesToCopy).toContain('.github/workflows/release.yml')
    })

    it('removes release workflow when semantic release disabled', () => {
        const plan = buildWorkflowPlan({ isInitSemanticRelease: false })
        expect(plan.filesToRemove).toContain('.github/workflows/release.yml')
    })

    it('does not copy or provide TODO to Issue workflow', () => {
        const plan = buildWorkflowPlan({ isInitSemanticRelease: true })
        expect(plan.filesToCopy).not.toContain('.github/workflows/todo.yml')
        expect(plan.filesToRemove).toContain('.github/workflows/todo.yml')
        expect(fs.existsSync(path.join(getCurrentDir(import.meta.url), '../../templates/.github/workflows/todo.yml'))).toBe(false)
    })
})

describe('shouldRemoveDependabot', () => {
    it('removes when project is closed source', () => {
        expect(shouldRemoveDependabot({ isOpenSource: false, isRemoveDependabot: false })).toBe(true)
    })

    it('respects explicit removal flag', () => {
        expect(shouldRemoveDependabot({ isOpenSource: true, isRemoveDependabot: true })).toBe(true)
    })
})

describe('adjustDependabotConfig', () => {
    const buildBaseConfig = (): DependabotConfig => ({
        version: 2,
        updates: [
            {
                'package-ecosystem': 'npm',
                directory: '/',
                'open-pull-requests-limit': 10,
                schedule: {
                    interval: 'daily',
                    time: '01:00',
                    timezone: 'UTC',
                },
            },
        ],
    })

    it('normalizes schedule and adds art-template ignore when needed', () => {
        const pkg: IPackage = { dependencies: { 'art-template': '^4.13.1' } }
        const result = adjustDependabotConfig({ dependabot: buildBaseConfig(), pkg })
        const npmUpdate = result.updates.find((update) => update['package-ecosystem'] === 'npm')
        expect(npmUpdate?.schedule).toEqual({ interval: 'monthly', time: '04:00', timezone: 'Asia/Shanghai' })
        expect(npmUpdate?.ignore).toEqual([
            {
                'dependency-name': 'art-template',
                versions: ['>= 4.13.3'],
            },
        ])
    })

    it('ensures github-actions updater exists', () => {
        const pkg: IPackage = { dependencies: {} }
        const result = adjustDependabotConfig({ dependabot: buildBaseConfig(), pkg })
        expect(result.updates.some((update) => update['package-ecosystem'] === 'github-actions')).toBe(true)
    })

    it('removes art-template ignore when dependency is absent', () => {
        const config = buildBaseConfig()
        config.updates[0].ignore = [
            {
                'dependency-name': 'art-template',
                versions: ['>= 4.13.3'],
            },
        ]
        const pkg: IPackage = { dependencies: {} }
        const result = adjustDependabotConfig({ dependabot: config, pkg })
        const npmUpdate = result.updates.find((update) => update['package-ecosystem'] === 'npm')
        expect(npmUpdate?.ignore).toBeUndefined()
    })

    it('does not duplicate github-actions updater if already present', () => {
        const config = buildBaseConfig()
        config.updates.push({
            'package-ecosystem': 'github-actions',
            directory: '/',
            'open-pull-requests-limit': 5,
            schedule: {
                interval: 'weekly',
                time: '05:00',
                timezone: 'UTC',
            },
        })
        const pkg: IPackage = { dependencies: {} }
        const result = adjustDependabotConfig({ dependabot: config, pkg })
        const actionsUpdates = result.updates.filter((update) => update['package-ecosystem'] === 'github-actions')
        expect(actionsUpdates).toHaveLength(1)
        expect(actionsUpdates[0].schedule).toEqual({ interval: 'monthly', time: '04:00', timezone: 'Asia/Shanghai' })
    })
})

describe('adjustMergifyConfig', () => {
    const buildBaseConfig = (): MergifyConfig => ({
        pull_request_rules: [
            {
                name: 'automatic merge for Dependabot pull requests',
                conditions: [
                    'check-success=Test',
                    'author~=^dependabot(|-preview)\\[bot\\]$',
                    'label=dependencies',
                ],
                actions: {
                    merge: {
                        method: 'rebase',
                    },
                },
            },
        ],
    })

    it('adds dependfix rule and keeps existing dependabot rule', () => {
        const result = adjustMergifyConfig({ mergify: buildBaseConfig() })
        expect(result.pull_request_rules).toHaveLength(2)
        expect(result.pull_request_rules[0].name).toBe('automatic merge for Dependabot pull requests')
        expect(result.pull_request_rules[1]).toEqual({
            name: 'automatic merge for dependfix pull requests',
            conditions: [
                'check-success=Test',
                'author~=^(.+?\\+)?dependfix\\[bot\\]$',
                'base=master',
                '-draft',
                'label!=duplicate',
            ],
            actions: {
                merge: {
                    method: 'rebase',
                },
            },
        })
    })

    it('is idempotent and does not duplicate dependfix rule', () => {
        const once = adjustMergifyConfig({ mergify: buildBaseConfig() })
        const twice = adjustMergifyConfig({ mergify: once })
        expect(twice).toEqual(once)
        expect(twice.pull_request_rules.filter((rule) => rule.name.includes('dependfix'))).toHaveLength(1)
    })

    it('normalizes existing dependfix rule while preserving extra conditions', () => {
        const config: MergifyConfig = {
            pull_request_rules: [
                {
                    name: 'custom dependfix rule',
                    conditions: [
                        'author~=dependfix\\[bot\\]$',
                        'label=bugfix',
                    ],
                    actions: {
                        comment: { message: 'merging' },
                        merge: { method: 'merge' },
                    },
                },
            ],
        }
        const result = adjustMergifyConfig({ mergify: config })
        expect(result.pull_request_rules).toHaveLength(1)
        const rule = result.pull_request_rules[0]
        expect(rule.name).toBe('custom dependfix rule')
        expect(rule.conditions).toEqual(expect.arrayContaining([
            'label=bugfix',
            'author~=^(.+?\\+)?dependfix\\[bot\\]$',
            'check-success=Test',
            'base=master',
            '-draft',
            'label!=duplicate',
        ]))
        expect(rule.conditions).not.toContain('author~=dependfix\\[bot\\]$')
        expect(rule.conditions.filter((condition) => condition.includes('dependfix'))).toHaveLength(1)
        expect(rule.actions.comment).toEqual({ message: 'merging' })
        expect(rule.actions.merge?.method).toBe('rebase')
    })

    it('creates pull_request_rules when config is empty', () => {
        const result = adjustMergifyConfig({})
        expect(result.pull_request_rules).toHaveLength(1)
        expect(result.pull_request_rules[0].name).toBe('automatic merge for dependfix pull requests')
    })

    it('does not treat unrelated rule mentioning dependfix in name as merge rule', () => {
        const config: MergifyConfig = {
            pull_request_rules: [
                {
                    name: 'comment on dependfix PRs',
                    conditions: ['author~=^dependfix\\[bot\\]$'],
                    actions: {
                        comment: { message: 'thanks' },
                    },
                },
            ],
        }
        const result = adjustMergifyConfig({ mergify: config })
        // 无 merge 动作的规则不会被升级为自动合并规则，而是新增独立 dependfix 合并规则
        expect(result.pull_request_rules).toHaveLength(2)
        expect(result.pull_request_rules[0].actions.merge).toBeUndefined()
        expect(result.pull_request_rules[0].actions.comment).toEqual({ message: 'thanks' })
        expect(result.pull_request_rules[1].name).toBe('automatic merge for dependfix pull requests')
    })
})

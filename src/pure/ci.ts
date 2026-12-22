import lodash from 'lodash'

import { IPackage } from '@/types/interfaces'

const { cloneDeep } = lodash

export interface WorkflowPlan {
    filesToCopy: string[]
    filesToRemove: string[]
}

export interface WorkflowOptions {
    isInitSemanticRelease: boolean
}

export function buildWorkflowPlan(options: WorkflowOptions): WorkflowPlan {
    const filesToCopy = ['.github/workflows/test.yml', '.github/workflows/todo.yml']
    const filesToRemove = ['.github/workflows/auto-merge.yml', '.github/release.yml']
    const releaseWorkflow = '.github/workflows/release.yml'
    if (options.isInitSemanticRelease) {
        filesToCopy.push(releaseWorkflow)
    } else {
        filesToRemove.push(releaseWorkflow)
    }
    return { filesToCopy, filesToRemove }
}

export interface DependabotRemovalOptions {
    isOpenSource: boolean
    isRemoveDependabot?: boolean
}

export function shouldRemoveDependabot(options: DependabotRemovalOptions): boolean {
    return !options.isOpenSource || Boolean(options.isRemoveDependabot)
}

export interface DependabotSchedule {
    interval: string
    time: string
    timezone: string
}
export interface DependabotIgnore {
    'dependency-name': string
    versions?: string[]
}
export interface DependabotUpdate {
    'package-ecosystem': string
    directory: string
    'open-pull-requests-limit': number
    schedule: DependabotSchedule
    ignore?: DependabotIgnore[]
}
export interface DependabotConfig {
    version: number
    updates: DependabotUpdate[]
}

export interface DependabotAdjustParams {
    dependabot: DependabotConfig
    pkg: IPackage
}

export interface MergifyMergeAction {
    method: string
    [key: string]: unknown
}

export interface MergifyRule {
    name: string
    conditions: string[]
    actions: {
        merge?: MergifyMergeAction
        [key: string]: unknown
    }
}

export interface MergifyConfig {
    pull_request_rules: MergifyRule[]
}

export const DEPENDFIX_AUTHOR_CONDITION = 'author~=^(.+?\\+)?dependfix\\[bot\\]$'

/**
 * dependfix 自动合并规则（与仓库 CI job 名 Test 保持一致）
 */
export const DEPENDFIX_MERGE_RULE: MergifyRule = {
    name: 'automatic merge for dependfix pull requests',
    conditions: [
        'check-success=Test',
        DEPENDFIX_AUTHOR_CONDITION,
        'base=master',
        '-draft',
        'label!=duplicate',
    ],
    actions: {
        merge: {
            method: 'rebase',
        },
    },
}

export interface MergifyAdjustParams {
    mergify?: Partial<MergifyConfig> | null
}

function isDependfixRule(rule: MergifyRule): boolean {
    if (rule?.name === DEPENDFIX_MERGE_RULE.name) {
        return true
    }
    const hasDependfixAuthor = Array.isArray(rule?.conditions) && rule.conditions.some((condition) => typeof condition === 'string' && condition.startsWith('author~=') && condition.includes('dependfix'))
    return hasDependfixAuthor && Boolean(rule?.actions?.merge)
}

/**
 * 幂等地向 Mergify 配置补齐 dependfix 合并规则，保留既有规则与其他条件
 */
export function adjustMergifyConfig(params: MergifyAdjustParams): MergifyConfig {
    const next = cloneDeep(params.mergify ?? {}) as MergifyConfig
    next.pull_request_rules = Array.isArray(next.pull_request_rules) ? next.pull_request_rules : []
    const existing = next.pull_request_rules.find(isDependfixRule)
    if (!existing) {
        next.pull_request_rules.push(cloneDeep(DEPENDFIX_MERGE_RULE))
        return next
    }
    const currentConditions = Array.isArray(existing.conditions) ? existing.conditions : []
    // 移除旧的 dependfix author 正则，避免多条 author 条件按 AND 叠加导致规则无法命中
    existing.conditions = currentConditions.filter((condition) => !(typeof condition === 'string'
        && condition.startsWith('author~=')
        && condition.includes('dependfix')
        && condition !== DEPENDFIX_AUTHOR_CONDITION))
    for (const condition of DEPENDFIX_MERGE_RULE.conditions) {
        if (!existing.conditions.includes(condition)) {
            existing.conditions.push(condition)
        }
    }
    existing.actions = existing.actions ?? {}
    existing.actions.merge = {
        ...(existing.actions.merge ?? {}),
        method: 'rebase',
    }
    return next
}

export function adjustDependabotConfig(params: DependabotAdjustParams): DependabotConfig {
    const next = cloneDeep(params.dependabot)
    const npmUpdate = next.updates?.find((update) => update['package-ecosystem'] === 'npm')
    if (npmUpdate) {
        npmUpdate.schedule ??= { interval: 'monthly', time: '04:00', timezone: 'Asia/Shanghai' }
        npmUpdate.schedule.interval = 'monthly'
        npmUpdate.schedule.time = '04:00'
        npmUpdate.schedule.timezone = 'Asia/Shanghai'

        const needsArtTemplateIgnore = Boolean(params.pkg?.dependencies?.['art-template'])
        const currentIgnores = npmUpdate.ignore ?? []
        const hasArtTemplateIgnore = currentIgnores.some((item) => item['dependency-name'] === 'art-template')
        if (needsArtTemplateIgnore && !hasArtTemplateIgnore) {
            currentIgnores.push({
                'dependency-name': 'art-template',
                versions: ['>= 4.13.3'],
            })
        }
        npmUpdate.ignore = needsArtTemplateIgnore ? currentIgnores : undefined
    }

    const githubActionsUpdate = next.updates?.find((update) => update['package-ecosystem'] === 'github-actions')
    if (githubActionsUpdate) {
        githubActionsUpdate.schedule ??= { interval: 'monthly', time: '04:00', timezone: 'Asia/Shanghai' }
        githubActionsUpdate.schedule.interval = 'monthly'
        githubActionsUpdate.schedule.time = '04:00'
        githubActionsUpdate.schedule.timezone = 'Asia/Shanghai'
    } else {
        next.updates.push({
            'package-ecosystem': 'github-actions',
            directory: '/',
            'open-pull-requests-limit': 20,
            schedule: {
                interval: 'monthly',
                time: '04:00',
                timezone: 'Asia/Shanghai',
            },
        })
    }

    return next
}

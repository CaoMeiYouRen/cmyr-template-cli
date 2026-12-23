import { TEMPLATE_NAME_ALIASES, TEMPLATES_META_LIST } from '@/core/constants'
import { TemplateMeta } from '@/types/interfaces'

/**
 * 解析模板名（兼容旧模板名别名）
 */
export function resolveTemplateName(templateName: string): string {
    if (typeof templateName !== 'string') {
        return templateName
    }
    return Object.prototype.hasOwnProperty.call(TEMPLATE_NAME_ALIASES, templateName)
        ? TEMPLATE_NAME_ALIASES[templateName]
        : templateName
}

export function getTemplateMeta(templateName: string): TemplateMeta {
    const resolvedName = resolveTemplateName(templateName)
    const templateMeta = TEMPLATES_META_LIST.find((t) => t.name === resolvedName)
    if (!templateMeta) {
        throw new Error(`Unknown template: ${templateName}`)
    }
    return templateMeta
}

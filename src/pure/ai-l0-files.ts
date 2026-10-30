/**
 * L0 文件分发路径映射（资产仓库相对路径前缀 -> 项目侧相对路径前缀）
 * 规范骨架统一落到 docs/standards/，与项目既有规范目录保持一致
 */
const AI_L0_FILE_PATH_MAPPINGS = [
    { sourcePrefix: 'standards', targetPrefix: 'docs/standards' },
]

/**
 * 已作为 AGENTS.md 生成输入消费、不再重复分发的 L0 文件
 * 直接复制会在项目里产生第二份规则正文，违反单点权威
 */
const AI_L0_CONSUMED_FILES = new Set([
    'global/AGENTS.template.md',
    'global/AGENTS.md',
])

/**
 * 解析 L0 文件在项目侧的目标路径
 * 规范骨架映射到 docs/standards/，其余保持仓库内相对路径；
 * 已作为模板输入消费的文件返回 null，不参与分发
 *
 * @param relativePath 资产仓库内相对路径（posix 或平台分隔符均可）
 * @returns 项目侧相对路径（posix 风格），不分发时返回 null
 */
export function resolveL0FileTarget(relativePath: string): string | null {
    const normalized = relativePath.replace(/\\/g, '/').replace(/^\.\//, '')
    if (!normalized || normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized) || normalized.split('/').includes('..')) {
        return null
    }
    if (AI_L0_CONSUMED_FILES.has(normalized)) {
        return null
    }
    const mapping = AI_L0_FILE_PATH_MAPPINGS.find((item) => normalized === item.sourcePrefix || normalized.startsWith(`${item.sourcePrefix}/`))
    if (!mapping) {
        return normalized
    }
    const suffix = normalized.slice(mapping.sourcePrefix.length).replace(/^\//, '')
    return suffix ? `${mapping.targetPrefix}/${suffix}` : mapping.targetPrefix
}

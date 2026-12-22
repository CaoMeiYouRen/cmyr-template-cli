import type { TemplateMeta } from '@/types/interfaces'

// 常见依赖 map
export const COMMON_DEPENDENCIES = {
    devDependencies: {
        '@types/fs-extra': '^11.0.4',
        '@types/lodash': '^4.17.28',
        '@types/lodash-es': '^4.17.12',
        '@types/md5': '^2.3.6',
    },
    dependencies: {
        'await-to-js': '^3.0.0',
        axios: '^1.22.0',
        'cmyr-error-collection': '^1.7.2',
        'cmyr-sign': '^1.1.2',
        dayjs: '^1.11.23',
        'fs-extra': '^11.4.1',
        'isomorphic-unfetch': '^4.0.2',
        lodash: '^4.18.1',
        'lodash-es': '^4.18.1',
        'p-limit': '^7.3.3',
        'p-queue': '^10.0.0',
        // 4.7+ 要求 Node ^22.23.4 || ^24.22.1 || >=26.12.1，保留 4.6.x 兼容生成项目的 Node >=22 声明
        'push-all-in-one': '~4.6.1',
        'leancloud-storage': '^4.15.2',
        yaml: '^2.9.1',
    },
}

export const NODE_DEPENDENCIES = {
    devDependencies: {
        tsx: '^4.23.16',
    },
    dependencies: {
        cron: '^5.0.1',
        dotenv: '^18.0.10',
        log4js: '^6.9.1',
        md5: '^2.3.0',
        rimraf: '^6.1.6',
        'rss-parser': '^3.13.0',
        zx: '^8.8.5',
    },
}

export const VUE2_DEPENDENCIES = {
    devDependencies: {},
    dependencies: {
        '@smallwei/avue': '^2.13.2',
        '@vueuse/core': '^10.11.1',
        'element-ui': '^2.15.14',
        vuetify: '^2.7.2',
    },
}

export const VUE3_DEPENDENCIES = {
    devDependencies: {},
    dependencies: {
        '@smallwei/avue': '^3.10.0',
        '@vueuse/core': '^15.1.0',
        'element-plus': '^2.14.10',
        vuetify: '^4.4.1',
    },
}

export const WEB_DEPENDENCIES = {
    devDependencies: {},
    dependencies: {
        'animate.css': '^4.1.1',
        'normalize.css': '^8.0.1',
    },
}


export interface InjectedDependencyContext {
    runtime?: TemplateMeta['runtime']
    vueVersion?: TemplateMeta['vueVersion']
}

/**
 * 解析注入到生成项目的依赖版本（受控版本表优先，未知依赖回退到查询 npm）
 */
export function resolveInjectedDependencyVersion(
    name: string,
    context: InjectedDependencyContext = {},
): string | undefined {
    const maps: Array<{ dependencies?: Record<string, string>, devDependencies?: Record<string, string> }> = [COMMON_DEPENDENCIES as { dependencies: Record<string, string>, devDependencies: Record<string, string> }]
    if (context.runtime === 'nodejs') {
        maps.push(NODE_DEPENDENCIES)
    }
    if (context.runtime === 'browser') {
        maps.push(WEB_DEPENDENCIES)
    }
    if (context.vueVersion === 2) {
        maps.push(VUE2_DEPENDENCIES)
    }
    if (context.vueVersion === 3) {
        maps.push(VUE3_DEPENDENCIES)
    }
    for (const map of maps) {
        if (map.dependencies?.[name]) {
            return map.dependencies[name]
        }
        if (map.devDependencies?.[name]) {
            return map.devDependencies[name]
        }
    }
    return undefined
}

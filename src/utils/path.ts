import path from 'path'
import { fileURLToPath } from 'url'

/**
 * 获取当前 ESM 模块文件所在目录
 */
export function getCurrentDir(metaUrl: string): string {
    return path.dirname(fileURLToPath(metaUrl))
}

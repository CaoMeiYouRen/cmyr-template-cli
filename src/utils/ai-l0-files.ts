import path from 'path'
import fs from 'fs-extra'
import { resolveL0FileTarget } from '@/pure/ai-l0-files'

/**
 * 播种 L0 精选文件到项目
 * 与技能/代理快照不同，文件由项目按 TODO 自行维护，因此：
 * 只写入缺失文件、不覆盖已有文件、不计入快照哈希
 *
 * @param sourceDir 源根目录
 * @param projectPath 目标项目路径
 * @param files L0 文件清单（相对资产仓库根目录）
 * @returns 实际写入的项目侧相对路径
 */
export async function copyL0Files(sourceDir: string, projectPath: string, files: string[]): Promise<string[]> {
    const copied: string[] = []
    for (const file of files) {
        const targetRelPath = resolveL0FileTarget(file)
        if (!targetRelPath) {
            continue
        }
        const sourcePath = path.join(sourceDir, file)
        if (!await fs.pathExists(sourcePath)) {
            console.warn(`警告: L0 文件 ${file} 在资产仓库中不存在，已跳过`)
            continue
        }
        const stat = await fs.stat(sourcePath)
        if (stat.isDirectory()) {
            copied.push(...await seedDirectory(sourcePath, path.join(projectPath, targetRelPath), targetRelPath))
            continue
        }
        if (await seedFile(sourcePath, path.join(projectPath, targetRelPath))) {
            copied.push(targetRelPath)
        }
    }
    return copied
}

/**
 * 递归播种目录：只写入项目侧缺失的文件
 *
 * @param sourceDir 源目录
 * @param targetDir 目标目录
 * @param targetRelPath 目标目录相对项目根路径（posix 风格）
 * @returns 实际写入的项目侧相对路径
 */
async function seedDirectory(sourceDir: string, targetDir: string, targetRelPath: string): Promise<string[]> {
    const copied: string[] = []
    const entries = await fs.readdir(sourceDir, { withFileTypes: true })
    for (const entry of entries) {
        const sourcePath = path.join(sourceDir, entry.name)
        const targetPath = path.join(targetDir, entry.name)
        const childRelPath = `${targetRelPath}/${entry.name}`
        if (entry.isDirectory()) {
            copied.push(...await seedDirectory(sourcePath, targetPath, childRelPath))
        } else if (entry.isFile() && await seedFile(sourcePath, targetPath)) {
            copied.push(childRelPath)
        }
    }
    return copied
}

/**
 * 写入单个种子文件，已存在时保留项目内容
 *
 * @param sourcePath 源文件
 * @param targetPath 目标文件
 * @returns 是否写入
 */
async function seedFile(sourcePath: string, targetPath: string): Promise<boolean> {
    if (await fs.pathExists(targetPath)) {
        return false
    }
    await fs.ensureDir(path.dirname(targetPath))
    await fs.copyFile(sourcePath, targetPath)
    return true
}

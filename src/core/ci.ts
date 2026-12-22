import path from 'path'
import fs from 'fs-extra'
import yaml from 'yaml'
import ora from '@/utils/spinner'
import { InitAnswers, IPackage } from '@/types/interfaces'
import { copyFilesFromTemplates, removeFiles } from '@/utils/files'
import { readPackageJson } from '@/utils/package-json'
import { adjustDependabotConfig, adjustMergifyConfig, buildWorkflowPlan, shouldRemoveDependabot, DependabotConfig, MergifyConfig } from '@/pure/ci'

export async function initGithubWorkflows(projectPath: string, answers: InitAnswers) {
    const loading = ora('正在初始化 Github Workflows ……').start()
    try {
        const plan = buildWorkflowPlan({ isInitSemanticRelease: answers.isInitSemanticRelease })
        const dir = path.join(projectPath, '.github/workflows')
        if (!await fs.pathExists(dir)) {
            await fs.mkdirp(dir)
        }
        if (plan.filesToRemove.length) {
            await removeFiles(projectPath, plan.filesToRemove)
        }
        if (plan.filesToCopy.length) {
            await copyFilesFromTemplates(projectPath, plan.filesToCopy)
        }
        loading.succeed('Github Workflows 初始化成功！')
    } catch (error) {
        loading.fail('Github Workflows 初始化失败！')
        console.error(error)
    }
}

const DEPENDABOT_FILES = ['.github/dependabot.yml', '.github/mergify.yml']
const MERGIFY_FILE = '.github/mergify.yml'

export async function initDependabot(projectPath: string, answers: InitAnswers) {
    try {
        if (shouldRemoveDependabot({ isOpenSource: answers.isOpenSource, isRemoveDependabot: answers.isRemoveDependabot })) {
            await removeFiles(projectPath, DEPENDABOT_FILES)
            return
        }
        const dependabotPath = path.join(projectPath, '.github/dependabot.yml')
        if (await fs.pathExists(dependabotPath)) {
            const pkg: IPackage = await readPackageJson(projectPath)
            const dependabot: DependabotConfig = yaml.parse(await fs.readFile(dependabotPath, 'utf-8'))
            const updated = adjustDependabotConfig({ dependabot, pkg })
            await fs.writeFile(dependabotPath, yaml.stringify(updated))
        }
        await initMergifyConfig(projectPath)
    } catch (error) {
        console.error(error)
    }
}

async function initMergifyConfig(projectPath: string) {
    const mergifyPath = path.join(projectPath, MERGIFY_FILE)
    if (!await fs.pathExists(mergifyPath)) {
        await fs.mkdirp(path.dirname(mergifyPath))
        await copyFilesFromTemplates(projectPath, [MERGIFY_FILE])
    }
    const mergify: MergifyConfig = yaml.parse(await fs.readFile(mergifyPath, 'utf-8')) ?? { pull_request_rules: [] }
    const updated = adjustMergifyConfig({ mergify })
    await fs.writeFile(mergifyPath, yaml.stringify(updated))
}

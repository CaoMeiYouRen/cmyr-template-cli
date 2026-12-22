import path from 'path'
import { Command } from 'commander'
import minimist from 'minimist'
import fs from 'fs-extra'
import { loadTemplateCliConfig } from './utils/config'
import { aiUpdateCommand } from './commands/ai-update'
import { getCurrentDir } from './utils/path'

const program = new Command('ct')
    .description('草梅项目创建器')

const currentDir = getCurrentDir(import.meta.url)
const pkg = fs.readJSONSync(path.join(currentDir, '../package.json'))
program.version(pkg?.version || '1.0.0', '-v, --version')

const args = process.argv.slice(2)

if (args.length === 0) { // 如果只传入了 ct，则默认执行 ct create
    args.push('create')
    process.argv.push('create')
}

const argv = minimist(args)
program.option('-d, --debug', 'debug')

const create = new Command('create')
    .description('创建项目')
    .action(async () => {
        // 先完成 argv 归一化再动态加载 plop，确保 plop 读取到默认 create 命令
        const { Plop, run } = await import('plop')
        Plop.prepare({
            cwd: argv.cwd,
            configPath: path.resolve(currentDir, './plopfile.js'),
            preload: argv.preload || [],
            completion: argv.completion,
        }, (env) => {
            Plop.execute(env, (preparedEnv) => run(preparedEnv, undefined, true))
        })
    })

program.addCommand(create)

const aiUpdate = new Command('ai-update')
    .description('更新 AI 基建快照（技能/代理/植入清单）')
    .option('-p, --path <path>', '项目路径（默认当前目录）', process.cwd())
    .action(async (opts: { path: string }) => {
        try {
            const config = await loadTemplateCliConfig()
            await aiUpdateCommand(opts.path, config)
            process.exit(0)
        } catch (error) {
            console.error(error)
            process.exit(1)
        }
    })

program.addCommand(aiUpdate)

program.parse(process.argv)

const opts = program.opts()

if (opts.debug) {
    console.log(args)
    console.log(argv)
    console.log(opts)
}

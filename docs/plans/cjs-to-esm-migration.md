# cmyr-template-cli CJS → ESM 与大版本工具链迁移方案

> 状态：**已实施完成（P0–P4），beta 2.0.0-beta.5 已验证；待正式 2.0.0 合并/发布确认**
> 日期：2026-12-22（2026-12-28 更新状态）  
> 目标版本：**2.0.0**（major，已确认；正式发布时点待确认）  
> 适用仓库：`cmyr-template-cli`（用户已于 2026-12-22 确认；P0–P4 已完成并合并到 `beta`，已发布 `2.0.0-beta.1`–`2.0.0-beta.5`；当前进行正式 `2.0.0` 合并/发布准备，推送与发布时点待用户确认）

## 一、目标与范围

### 1.1 目标

1. 将 cmyr-template-cli 自身从 CommonJS（`type: commonjs`、tsup CJS 输出）迁移为 ESM（`type: module`，产物 ESM/mjs）。
2. 解除 CJS 时代遗留依赖限制，优先升级 `plop` 2.7.6 → 4.x，并处理 `lodash`/`ora` 等旧依赖的 ESM 兼容。
3. 对齐 Node 最低版本、ESLint、Vitest、TypeScript 等工具链大版本，清理失效的 pnpm override。
4. 设计 `dev` 开发分支、`beta` 预览分支与 `master` 正式发布分支的协作和 npm dist-tag 发布流程。
5. 保持 CLI 对外命令、参数、模板生成结果和生成的用户项目模块格式不变。

### 1.2 非目标（规划时范围）

> 说明：以下为规划阶段约束；实施阶段已按用户授权同步更新 `AGENTS.md`、CI/发布配置与相关文档，详见第四章与第五章。

- 不修改、归档任何外部模板仓库，不改变 15 个启用模板/6 个淘汰模板/4 个低维护模板的既有治理结论。
- 不把生成的用户项目强制迁移为 ESM；各模板仍按自身技术栈提供 CJS/ESM 配置（例如 Node 项目继续按模板的 `jsModuleType` 选择）。

## 二、当前基线与漂移处理（P0 前置）

### 2.1 仓库/发布状态（迁移前基线，2026-12-22 只读核对）

| 项目 | 现状 | 处理建议 |
|---|---|---|
| 本地分支/工作区 | `master`，HEAD `994db28`，`git status` 干净 | 保留现有已审模板治理提交，不清理历史 |
| 本地 `origin/master` 引用 | `994db28`（stale，未 fetch release commit） | 实施前 `git fetch origin` 并确认远端 master |
| 远端 `master` | `bd08a115...`，为 `v1.47.0` 的 semantic-release release commit | 以最新 `origin/master`（`bd08a11`）为迁移基线 |
| npm 最新版 | **1.47.0**（2026-12-22T12:25Z 发布） | 正式迁移基线版本；2.0.0 需在其后发布 |
| 本地 `package.json` | version `1.46.1`（release commit 尚未 pull 到本地） | 实施前同步 release commit，避免版本号/CHANGELOG 冲突 |
| 分支关系 | 本地无待推送业务提交；远端领先 1 个 release commit | P0 以 `origin/master` 新建 `dev`，不基于旧 HEAD 切分支 |

**基线处理步骤（P0，需用户先确认分支策略）：**

1. `git fetch origin`，确认 `origin/master` 指向 `bd08a11` 或其后继；检查工作区干净、无未审改动。
2. 将本地 `master` 对齐到 `origin/master`（快进或 `git pull --rebase`，不 force）。
3. 若 `bd08a11` 之后已有新的 Dependabot/发布提交，以最新 `origin/master` 为基线，不假设固定 SHA。
4. 从最新 `origin/master` 创建 `dev`；仅在 P1–P4 验证后合并到 `beta` 预览，最后经确认合并回 `master`。

> 当前状态（2026-12-28）：迁移前基线已演进；`master` 当前为 `4ba142e`（`v1.47.1` + 依赖/模板修复），`beta` 为 `ca1d550`（含 `v2.0.0-beta.5`），npm dist-tags 为 `latest=1.47.1`、`beta=2.0.0-beta.5`；正式 `2.0.0` 合并/发布待用户确认。

### 2.2 现有模板治理状态（保持不动）

- `src/core/constants.ts`：15 个启用模板、6 个已注释停用模板、4 个低维护模板（`ts-template`、`express-template`、`github-action-template`、`uni-vite2-template`）。
- `README.md` 的「模板列表」已与启用模板一致；模板注册表维持 15 个启用模板，本次仅按授权完成外部模板命名对齐与旧名别名兼容。
- 注意：`spring-boot-v3-template` 外部仓库实际已重命名为 `spring-boot-latest-template`，CLI 常量已对齐为 `spring-boot-latest-template` 并提供 `spring-boot-v3-template` 旧名别名兼容。

## 三、现状与迁移卡点清单

### 3.1 package.json 与 CLI 入口

| 卡点 | 文件:行号 | 影响 | 解决方式 | 风险/验证点 |
|---|---|---|---|---|
| 模块类型声明为 CJS | `package.json:8` `"type": "commonjs"` | 不能直接运行 ESM 产物；需要按 ESM 语义加载依赖 | 改为 `"type": "module"` | 检查 npm 安装后 `bin` 执行、`npx` 调用、Windows `.cmd` shim |
| 入口/产物路径 | `package.json:7` `main: dist/index.js`；`:16-18` bin 指向 `dist/index.js`；`:27` `start: node ./dist/index.js` | 若 tsup 改为 `.mjs` 输出而未同步，会找不到入口 | 推荐 `type: module` + tsup ESM 仍输出 `dist/index.js`（见 3.3）；或统一改为 `.mjs` 并同步 `main`/`bin`/`start`/plopfile 路径 | `npm pack` 后检查文件权限、shebang、`bin` 路径 |
| Node engines 过低 | `package.json:13-14` `"node": ">=18"` | 已安装的运行时依赖 `commander@15` 要 `>=22.12`，`@lint-md/core@2.6.1` 要 `>=20`；开发依赖 `tsup@9.0.0` 要 `^22.18.0 \|\| ^24.11.0 \|\| >=26.0.0`，`vitest@4.1.11` 要 `^20.0.0 \|\| ^22.0.0 \|\| >=24.0.0`；Node 18 上 `require(commander)` 风险高 | 发布包 `engines` 建议提高到 `>=22.12.0`（满足运行时依赖）；开发/CI 矩阵使用 Node 22.18+ 或 24.11+；同步 README:39、AGENTS.md:22-25、CI | 发布包 engines 与开发/CI Node 矩阵分别验证；确认是否接受放弃 Node 18/20 旧版本 |
| 无 `exports`/`module`/`types`、无 `packageManager` | `package.json:1-19`（字段缺失） | CLI 非库形态下不强制；但发布自描述不足 | 可选补 `packageManager: "pnpm@11.x"`；`exports`/`types` 按是否对外提供 API 决定 | 不扩大范围；若加 `exports` 验证 npm 包可解析 |
| 脚本直接调用 npm/固定路径 | `package.json:31-32` `build:dev` 使用 `ct create`、`build:prod` 使用 `npm run`；`:30` `create: ct create` | 与 pnpm 约定不一致，迁移时容易使用旧产物 | 迁移时同步为 pnpm 脚本并确保 `ct` 全局可用或改用本地 `dist/index.js` | Windows shell/命令路径验证 |
| CLI 入口读取版本与 plopfile 路径 | `src/index.ts:12` `__dirname + ../package.json`；`:30` `configPath: path.resolve(__dirname, './plopfile.js')` | ESM 下无 `__dirname`；输出 `.mjs` 时 plopfile 路径必须跟随扩展名 | `fileURLToPath(import.meta.url)` / `import.meta.dirname`；确认 plopfile 扩展名并与 tsup 输出一致 | dev（tsx）、build（dist）、test（vitest）三套路径都要验证 |
| shebang/Windows 兼容 | `tsup.config.ts:41-43` banner `#!/usr/bin/env node`；`dist/index.js` 当前权限 755 | ESM 产物仍需 shebang；Windows 依赖 npm 生成的 `.cmd` shim | 保留 banner；验证 `npm i -g`/`npx`/Windows PowerShell 下 `ct --version` | 跨平台 smoke，不依赖 POSIX 路径分隔或 `chmod` |

### 3.2 tsconfig 与 TypeScript 解析

| 卡点 | 文件:行号 | 影响 | 解决方式 | 风险/验证点 |
|---|---|---|---|---|
| `module: commonjs` | `tsconfig.json:3` | 类型检查按 CJS 解析，和 ESM 输出不一致 | 推荐 `module: "esnext"` + `moduleResolution: "Bundler"`（本项目通过 tsup 打包，无需为每个相对导入补 `.js`）；若采用 `NodeNext` 则必须为相对导入补 `.js` 后缀 | `tsc --noEmit`；`paths: { "@/*": ["./src/*"] }` 保留；tsup 别名解析验证 |
| `esModuleInterop` / `allowSyntheticDefaultImports` | `tsconfig.json:14-15` 已开启 | 对默认导入的 CJS 依赖有帮助，迁移后保留 | 保持 true；结合 ESM 默认导出 mock 验证 | Vitest `vi.mock` 的 `{ default: ... }` 形状 |
| declaration 开启但构建不产出类型 | `tsconfig.json:11` `declaration: true`；`tsup.config.ts:35` `dts: false` | CLI 包无类型发布；容易误以为提供类型 API | 明确 CLI 定位：保持 `dts: false` 或决定补 `types`；不在迁移中默认扩展 | 与对外 API 决策一起确认 |
| 源码/测试中 `__dirname` | 见 3.4 | 类型检查和运行时均可能报 `ReferenceError` | 统一改 `import.meta.url` / `import.meta.dirname` | dev/tsx、vitest、dist 三种运行方式 |

### 3.3 tsup 构建与产物格式

| 卡点 | 文件:行号 | 影响 | 解决方式 | 风险/验证点 |
|---|---|---|---|---|
| 仅输出 CJS | `tsup.config.ts:6` `format: ['cjs']` | 需要通过 ESM 输出解除限制 | 改 `format: ['esm']`；推荐 `outExtension({ format })` 对 esm 返回 `.js`（配合 `type: module`），保持 `bin/main` 路径不变；备选：输出 `.mjs` 并同步所有路径 | `pnpm run build` 产物 head 检查不再含 `require(...)`；`node dist/index.js --version` |
| esm 分支当前输出 `.mjs` | `tsup.config.ts:14-18` | 若直接切换 format 而不改扩展名，`dist/index.mjs`/`plopfile.mjs` 与 `bin` 及 `src/index.ts:30` 不一致 | 选择并固定一种策略：A（推荐）`.js` ESM；B `.mjs` 并同步 `package.json`、`start`、`index.ts` | 二选一写入实现 PR，避免混用 |
| `shims: true` | `tsup.config.ts:37` | 可在产物中填充 `__dirname`/`import.meta.url` 互操作 | 保留；但源码、Vitest config、测试仍需显式改造，不能只依赖 bundler shim | 检查 ESM 产物中 `import.meta.url`/`fileURLToPath` 是否生成 |
| 外部依赖打包策略 | `tsup.config.ts:44-46` 注释 `external`/`noExternal` | 当前产物保留 `require("commander")`/`require("lodash")` 等 | ESM 输出后外部依赖由 Node 原生加载；需逐个确认 ESM 导入兼容（见 3.5） | 安装打包产物后真实 node 环境运行，而非仅在 tsx/vitest 中 |
| dts/shebang/权限 | `tsup.config.ts:35,41-43` | dts 未生成；shebang 需保留；npm bin 需可执行 | 保留 banner；决定 dts 策略；`npm pack` 检查 | `npm pack --dry-run` / 临时目录安装冒烟 |

### 3.4 代码中的 CJS 专有写法与路径读取

| 卡点 | 文件:行号 | 影响 | 解决方式 | 风险/验证点 |
|---|---|---|---|---|
| `module.exports` | `src/plopfile.ts:17` | ESM 必须改为 `export default`；且与 plop 2 加载方式冲突 | 配合 plop 4 改为 `export default function`（见 3.6） | plop 4 能发现并调用默认导出；`ct create` 流程验证 |
| `__dirname` 读取模板/版本/许可 | `src/index.ts:12,30`；`src/plopfile.ts:239`；`src/utils/files.ts:18`；`src/core/docker.ts:35,79,84`；`src/core/docs.ts:32,114,166`；`src/core/ai.ts:284,318,352` | ESM 无 `__dirname`，会让模板复制、Dockerfile/文档/LICENSE/README/FUNDING 生成路径失败 | 用 `path.dirname(fileURLToPath(import.meta.url))` 或 `import.meta.dirname`（目标 Node >=22 支持）封装，保持 `dist/../templates` 与 dev 路径语义 | 每个读取模板的 init 函数都用临时项目目录 smoke；覆盖 `templates/.claude`/`templates/licenses` 等 |
| 测试/配置中的 `__dirname` | `vitest.config.ts:16`；`src/utils/files.test.ts:28`；`src/core/ai-tools.test.ts:103,148,180` | ESM 下 config/test 可能报错；测试断言依赖模板路径 | config 用 `fileURLToPath(new URL('./src', import.meta.url))`；测试同步替换 | `pnpm test` + `pnpm coverage`；CI 与本地路径一致 |
| 动态 `import` 仅测试出现 | `src/utils/ai-scaffolding.test.ts:25` `importOriginal`；源码无 `require()` | 源码本身基本已是 ESM 语法；测试 mock 需按 ESM/Vitest 方式确认 | 保持源码无 `require`，逐个验证 `vi.mock` 默认导出结构 | Vitest 原生 ESM 下 mock 行为一致 |
| 源码中 lodash 命名导入 | 9 个文件见 3.5 | Node 原生 ESM 下 `import { cloneDeep } from 'lodash'` 实测失败 | 改为 `import lodash from 'lodash'` 后取属性，或切 `lodash-es` 并统一构建/类型 | Node 原生 ESM 运行产物，不能只靠 tsup/vitest 转译 |
| JSON/模板读取 | `src/index.ts:12` `fs.readJSONSync(path.join(__dirname,'../package.json'))`；`src/plopfile.ts:239` `fs.readdir(templates/licenses)` | ESM 下路径解析失败会导致启动/选项缺失 | 路径基准改 `import.meta.url`；必要时对 `dist` 与 `src` 用 `process.cwd()`/文件位置兼容逻辑 | `node dist/index.js --version`；交互选择许可证列表 smoke |

### 3.5 依赖兼容清单（当前锁定版本与 ESM/CJS 画像）

| 依赖 | 当前版本 | 模块形态/ESM 兼容性 | 处理建议 | 验证 |
|---|---|---|---|---|
| `plop` | `2.7.6` | CJS-only；`node-plop@0.26.3` 在 `lib/node-plop.js:297` 用 `require(plopfilePath)` 加载 plopfile | **升级到 `plop@4.0.5`**（`type: module`，支持 ESM `export default`/动态 import）；同步 `package.json:87`、`src/plopfile.ts:17`、`src/index.ts:28-34` | 验证 `ct create`、模板选择、actions/prompts、Windows |
| `ora` | `5.4.1` | CJS-only，`import ora from 'ora'` 在 ESM Node 可默认互操作 | 非硬阻塞；建议随工具链评估升级 `ora@10`（ESM，API 变化需验证） | spinner 各 init 失败/成功提示 |
| `commander` | `15.1.0` | ESM-only，`engines >=22.12`；当前 CJS 产物通过 `require("commander")` 在旧 Node 不可靠 | ESM 原生导入即可；引擎最低版本必须同步提升 | `node dist/index.js --version/--help` |
| `@lint-md/core` | `2.6.1` | 双出口（`import`/`require`），`engines >=20` | 保持；Node engines 提升 | `lintMd` 单测/CLI 生成项目描述 |
| `lodash` | `4.18.1` | CJS-only；原生 ESM 命名导入失败 | 改默认导入或切 `lodash-es`（9 个源文件）；注意 `@types/lodash-es` 与打包结果 | 产物级 `node` 运行，非仅比编译 |
| `fs-extra` | `11.4.0` | CJS main + `./esm` 子路径；默认导入可用 | 保持；模板中的 `fs-extra` 版本策略另行评估 | 文件复制/读写全流程 |
| `ejs` | `7.0.2` | 双出口（`import`/`require`），默认导入 | 保持 | 模板渲染单测 + 生成 smoke |
| `axios` | `1.20.0` | `exports` 提供 `require`/默认双分支 | 保持 | API 单测 mock、真实请求路径 |
| `libsodium-wrappers` | `0.8.4` | 双出口，默认导入；Vitest 当前 `inline` | 保持；验证 Vitest 5 下 `deps.inline` 配置变化 | api 测试 |
| `adm-zip` | `0.6.1` | CJS-only，默认导入可用（Node ESM 默认互操作） | 保持；如升级需验证下载源码 zip 流程 | 下载模板/解压测试 |
| `@colors/colors` | `1.6.0` | CJS-only，默认导入可用 | 保持或后续换 `picocolors`（非本轮必须） | 终端输出 smoke |
| `json5` | `2.2.1` | CJS main + module 字段；默认导入可用 | 保持 | package 配置解析测试 |
| `yaml` | `2.9.0` | 有 `exports`，默认导入可用 | 保持 | dependabot/mergify YAML 单测 |
| `minimist` | `1.2.5` | CJS-only，默认导入可用 | 保持；或后续换 Node `parseArgs`（非本轮必须） | CLI 参数 smoke |
| `dayjs` / `tslib` | `^1.11.20` / `^2.4.0` | 源码未见直接导入 | 迁移时确认是否被间接使用；无用则可单独清理（需确认） | 依赖审计/lint |
| `inquirer` | 仅 `@types/inquirer` dev | plop 2 依赖 `node-plop` 内部使用；当前源码仅类型导入 | plop 4 自带/需匹配 `@types/inquirer`，随 P2/P3 验证，避免混用 major | `tsc --noEmit`、prompts |

### 3.6 测试、覆盖率与质量门

- `vitest.config.ts:16` 用 `__dirname` 解析 `@` alias，需改 `fileURLToPath`/`new URL`。
- 现有测试为 Vitest globals + `vi.mock`，多数 mock 已返回 `{ default: ... }`；ESM 原生模式需验证 `fs-extra`/`ora`/`axios`/`libsodium-wrappers` 等默认导出 mock，以及 `src/utils/ai-scaffolding.test.ts:25` 的 `importOriginal`。
- 当前 25 个测试文件 / 39 个非测试 ts；`src/index.ts`、`src/plopfile.ts`、`core/setup.ts`、`tooling.ts`、`docs.ts`、`docker.ts`、`testing.ts`、`core/git.ts` 等无直接测试；无 coverage 阈值。迁移前应至少补 CLI 入口/plopfile/模板生成烟雾，并在 CI 加阈值。
- `src/utils/files.ts:18`、`core/docker.ts`、`core/docs.ts`、`core/ai.ts` 的模板路径依赖 `__dirname`，适合用临时目录 E2E 验证；不要只测纯函数。
- `src/utils/ai-scaffolding.test.ts:25` 用动态 `importOriginal`，Vitest 5 需复核 API 兼容。
- CI：`.github/workflows/test.yml:22` 仅跑 `node-version: lts/*`；建议加 Node 22/24 矩阵（开发/CI 最低取 Node 22.18+ 或 24.11+ 以满足 tsup 9/vitest 4），并与发布包 `engines` 的最低运行时要求分别验证，避免只测当前 LTS 漏掉最低支持版本。

### 3.7 依赖与工具链大版本升级关系

| 项目 | 当前 | 目标/策略 | 说明 |
|---|---|---|---|
| `eslint` | `^9.34.0`（package.json:58）；`eslint-config-cmyr` 2.3.1（:59） | **ESLint 10** + 匹配的 `eslint-config-cmyr`（需确认 3.x 兼容版本）；CI lint 门禁 | 已有 open PR #286（来自调研）；`eslint.config.mjs` 已是 ESM，迁移时同步验证 `typescript-eslint` 与 TS 版本 |
| `vitest` / `@vitest/coverage-v8` | `^4.1.6` / `^4.1.6`（:69,:50） | **Vitest 5 + coverage-v8 5 配对**；清理 `pnpm-workspace.yaml` 的 `@vitest/mocker` 等 override | 需处理 open PR #385/#376；同步检查 `deps.inline`、`vi.mock` API、Node engines |
| `typescript` | `^6.0.3`（:67） | **TS 7 生态暂缓**：先升级到 TypeScript 6 最新补丁并保持 `typescript-eslint`/`eslint-config-cmyr`/Vitest 兼容；TS 7 等生态（typescript-eslint、相关类型）明确支持后再另立任务 | 当前 TS 最新 7.1.2，但 TS7 与现有 lint/type 工具链存在破坏风险；Dependabot 可先 ignore TS major 或人工 gate |
| `typescript-eslint` | `^8.59.3`（:68） | 与 ESLint 10 / TS 6 对齐到兼容版本 | 核对 peerDependencies 与 `eslint-config-cmyr` |
| `plop` | `^2.7.6`（:87） | **plop 4.0.5**（P2） | 与 ESM 迁移强耦合，单独原子提交/验证 |
| `ora` | `^5.4.1`（:86） | 可选升级到 `ora 10`（ESM）；若不升级需接受旧版依赖 | 建议不阻塞 ESM 主迁移，单独评估输出 API 差异 |
| semantic-release 系列 | `@semantic-release/changelog ^6`、`@semantic-release/git ^10`、`semantic-release 26`（:39-40,:63） | 评估升级 changelog/git 大版本，配合 beta 预发布 | 与发布流程 P5 一起测试；不要与 P1/P2 混合提交 |
| pnpm overrides | `pnpm-workspace.yaml:1-27`（vite/form-data/undici/esbuild/@vitest/mocker 等大量 override） | 逐项确认是否仍需要；删除失效/已内置修复的 override，更新 lockfile | 每个清理都应跑 `pnpm install --frozen-lockfile` + 全量测试；不要为消除警告一股脑删除 |
| 其他旧依赖 | `@types/inquirer ^9`、`commitizen ^4`、`@semantic-release/*`、`lint-staged` 等 | 按大版本升级队列逐项处理；P3 可先处理与 ESM/ESLint/Vitest 强相关项 | 每项独立提交/独立 Review，避免大杂烩 |

### 3.8 模板行为兼容约束

- CLI 的 ESM 迁移只影响 `cmyr-template-cli` 自身；`src/utils/utils.ts` 下载外部模板仓库后仍由 `init*` 函数写入各项目。
- `templates/.github/*`、`templates/README.md` 等共享模板不应被本轮改为 ESM 示例；各用户项目仍由其模板仓库的 `package.json`/构建配置决定 CJS/ESM。
- `src/utils/dependencies.ts` 中常见依赖已按用户决定在 P4 逐一核对并更新到兼容的稳定版本（如 `fs-extra ^11.4.1`、`@types/fs-extra ^11.0.4`、`dayjs ^1.11.23`），不改变生成项目的模块格式。

## 四、分支与发布流程设计

### 4.1 分支模型（已确认：dev / beta / master）

```
origin/master (正式，迁移前基线 4ba142e / v1.47.1)
   └── dev (开发集成分支)
          ├── 特性/迁移小提交（按 P0–P4 推进）
          └── beta (预览分支，触发 beta 预发布)
                 └── PR/合并回 master（仅用户确认后）
```

- **dev**：日常开发与分阶段提交；仅运行 Test/类型/lint/build，不发布 npm。
- **beta**：从 dev 合并，作为可安装预览（`cmyr-template-cli@beta`）；只发布 prerelease，不更新 `latest`。
- **master**：正式发布分支；仅在 beta 验证通过且用户确认后合并，由 semantic-release 正式发布 major `2.0.0`。
- 用户已确认采用 `dev` / `beta` / `master` 分支模型，并已从最新 `origin/master` 切出 `dev`。

### 4.2 发布配置与脚本现状（已按 P0–P4 调整）

- `.github/workflows/release.yml` 触发条件为 `push master`、`push beta` 与 `workflow_dispatch`，使用 Node 26.13.1，并在执行 semantic-release 前运行 typecheck/lint/build/test；推送 `master` 会自动发布正式版并更新 `latest`，发布前须经用户确认。
- `release.config.mjs` 已配置 `branches: ['master', { name: 'beta', prerelease: true }]`，插件包含 `@semantic-release/npm`（`npmPublish: true`）、changelog、github 与 git，确保 dev 不触发发布。
- `.github/workflows/test.yml` 覆盖 `push`/`pull_request`/`workflow_dispatch`，包含 Node 22.18 / 24.11 测试矩阵与 Windows smoke，并运行 coverage。
- `package.json` 已提供 `check` 聚合脚本（typecheck/lint:check/build/test/coverage）与 `packageManager`，供 PR/beta 使用。
- 迁移前基线：`AGENTS.md:22-25` 曾写 Node >=18 / TypeScript CommonJS / tsup CJS；P4 已按用户授权同步更新为 ESM/Node 22.12.0 / tsup ESM。
- 发布由 semantic-release 自动生成 release commit 并推回 master（`v1.47.1` release commit 为实例）；必须避免把未确认的 dev/beta 提交直接推 master。

### 4.3 发布/回滚策略

- **beta 预发布**：`beta` 分支构建验证后，经用户授权由 workflow 以 prerelease tag（如 `beta`/`2.0.0-beta.x`）发布；安装验证 `npx cmyr-template-cli@beta --version` / 全局 `npm i -g cmyr-template-cli@beta`。
- **正式发布**：`beta` 验证通过并获用户确认后合并 `master`，确认版本为 major `2.0.0`，monitor Test/Release/Push 工作流至终态；不得把 beta 提交直接 force 覆盖 master。
- **回滚**：保留 `1.47.0`/`1.47.1` 作为稳定版；若 2.0.0 在 beta 出问题，在 beta 分支修复并重发下一个 prerelease；若正式版出严重问题，`git revert` 相关迁移提交并按 semantic-release 发布修复版本，必要时修正 npm `latest` dist-tag 回退到 `1.47.1`（需用户操作确认）；禁止 force push 覆盖公开历史。
- **发布门禁**：PR 独立 `code-reviewer` Review Gate Pass + CI 全绿（lint/typecheck/test/build、Node 矩阵、Windows smoke、npm pack 验证）+ 用户确认。

### 4.4 2.0.0 用户升级说明

- **环境要求**：升级到 Node.js >= 22.12.0；`package.json` 的 `engines.node` 已提升。
- **CLI 变化**：发布包改为 ESM（`type: module`），旧版 CJS 产物/调用方式不再兼容；`ct`、`ct create`、`ct ai-update` 命令与参数保持既有用法。
- **生成项目**：模板生成结果仍按各模板自身技术栈决定 CJS/ESM，不强制迁移已有或新生成的用户项目。
- **验证建议**：安装后执行 `ct --version` / `ct --help`，并确认生成项目所需 Node 版本与模板配置。
- **回滚**：如暂不适合升级，可继续使用 1.47.1（`latest` 或锁定版本）；正式版严重问题通过 revert + 新补丁版本修复，必要时由用户确认调整 `latest` dist-tag。

## 五、分阶段实施计划

> 说明：以下阶段为实施路线，**P0–P4 已完成并合并至 beta，已发布 `2.0.0-beta.1`–`2.0.0-beta.5`**；当前处于 P5 正式 `2.0.0` 合并/发布准备阶段，推送与发布时点待用户确认。每阶段独立小提交，Review Gate 后合入 dev；P1/P2 可分别作为原子提交，但在进入 beta 预览前必须合并完成并做集成 smoke。

| 阶段 | 范围 | 前置 | 验收标准 | 估算 | 风险/回滚 | 需用户确认 |
|---|---|---|---|---|---|---|
| **P0 基线与分支/版本策略** | fetch 对齐 `origin/master`（`bd08a11` / 1.47.0）；确认工作区干净；获批后建 `dev`/`beta`；更新分支/发布策略文档；确认 Node engines、目标版本 2.0.0、npm beta 权限 | 用户确认本方案；确认分支命名/engines/发布权限 | 基线 SHA 确认；工作区干净；分支/发布规则文档化；不改代码逻辑 | 0.25–0.5 人日（S） | 低；未同步 release commit 会导致版本冲突，先 pull | 分支命名、engines、是否允许 npm beta |
| **P1 构建与运行时 ESM 化** | `package.json` `type: module`、`main`/`bin`/`start`/`engines`；`tsconfig` ESNext+Bundler；`tsup` format esm + 统一产物扩展名 + 保留 shebang/shims；替换源码 `__dirname`（`index/plopfile/files/docker/docs/ai`）；修复 9 个文件共 10 条 lodash 命名导入；调整 `vitest.config.ts`/测试 `__dirname` | P0；确定产物 `.js` 还是 `.mjs` 策略 | `pnpm run typecheck/lint/test/build` 通过；`node dist/index.js --version`；无 `require(` 产物残留；单测通过 | 0.5–1 人日（S/M） | 中；`__dirname`/lodash 产物路径错误可先 revert P1 提交；P1 与 P2 未合并前不得进 beta | 输出扩展名策略 `.js` vs `.mjs` |
| **P2 plop 4 与生成流程适配** | `plop` 2.7.6→4.0.5、`@types/inquirer` 匹配；`src/plopfile.ts:17` `export default`；`src/index.ts:28-34` `Plop.launch`/configPath 适配；`ct create` 全流程 smoke（含模板选择、AI 交互、生成项目目录） | P1；确定 plop 4 兼容 API | 本地 `ct create`/`node dist/index.js create` 能完成至少 1 个模板生成；生成的 Node/Vue/Python 等模板文件仍符合各自格式；Windows 路径验证 | 0.5–1 人日（M） | 中-高；plop 4 API/生成器差异，必要时先在 dev 保留回滚提交并对比生成结果 | 是否同步升级 plop 依赖及相关工具 |
| **P3 工具链大版本升级** | ESLint 10 + `eslint-config-cmyr` 兼容版本 + `typescript-eslint`；Vitest 5 + coverage-v8 5 配对；清理 `pnpm-workspace.yaml` 失效 override；TS 6 补丁 vs TS 7 暂缓策略；semantic-release 大版本/ora 等按用户确认 | P1/P2 在 dev 基线稳定；先锁定 peer 兼容组合 | lint 0 error、typecheck 通过、test/coverage 通过、build 通过；无多余 override；锁文件可复现 | 1–2 人日（M） | 中；大版本组合破坏可拆分提交逐项 revert；TS7 暂缓需 ignore/人工 gate | TS 7 暂缓策略、是否升级 ora/semantic-release 插件 |
| **P4 测试、CI、文档与模板回归** | 补 CLI 入口/plopfile/E2E smoke；Node 22.18+/24.11+ CI 矩阵与 Windows smoke；`package.json` `check` 脚本/`packageManager`；README/AGENTS/CLAUDE 同步（Node/ESM/构建说明）；`docs/plan.md` 指针更新；`npm pack` 验证；模板生成兼容回归 | P1–P3 | CI 多 Node 版本、Windows/本地 smoke、npm pack 均通过；文档无过期 Node/CJS 描述；Review Gate Pass | 0.5–1 人日（M） | 低-中；文档/CI 改动可独立提交 | 是否增加 coverage 阈值/Windows CI 成本 |
| **P5 beta 发布验证与 major 发布** | 配置 beta 预发布 workflow/dist-tag（已完成）；合并 dev→beta，发布并验证 `@beta`（已完成，beta.1–beta.5）；npx/全局安装/ct create 冒烟（已完成）；用户确认后合并 master，发布 `2.0.0`（待确认）；监控全部 workflow；必要时修复/回滚 | P0–P4 全部通过 + 用户明确确认 + beta 验证 | beta/正式 npm 包可安装、CLI 可运行、模板生成正常；所有触发 CI success；无 force/绕钩子 | 0.5–1 人日（M） | 高影响（发布不可逆）；保留 1.47.0 tag/回滚方案；先 beta 再 latest | 允许 npm beta 发布、正式 major 发布时点 |

**总估算：约 3.25–6.5 人日（整体 M-L；主要变量在 plop 4 API 适配与 ESLint/Vitest 大版本组合）。**

## 六、裁定项记录（规划时列出，已确认）

> 说明：以下 1–9 项为规划阶段待裁定记录，均已按实施结果确认；当前剩余待确认项仅为正式 `2.0.0` 合并/推送/发布时点与门禁安排。
>
> 已确认结论摘要：采用 `dev` / `beta` / `master` 分支模型；目标版本 `2.0.0`；允许 beta dist-tag 预发布；发布包 `Node >=22.12.0` + ESM `.js` 产物；TS 7 暂缓；P3 纳入 ora 10 与 semantic-release 26（`@types/inquirer` 保持 9.x 兼容 plop 4）；P4 已更新模板注入依赖；Spring Boot 模板已重命名并保留旧名别名。

1. **分支命名与流转**：采用 `dev` + `beta` + `master`（推荐），还是 `dev` + `release/beta`/其他命名？`dev`/`beta` 是否从最新 `master`（`bd08a11` / v1.47.0）切出？
2. **目标版本号**：是否确认本次迁移为 major **2.0.0**？还是先 1.x minor 分批、最后 2.0.0？
3. **npm 预发布权限**：是否允许通过 `beta` dist-tag 发布预发布版本（不更新 `latest`）？是否允许后续在 master 正式发布 2.0.0（由 semantic-release 自动执行）？
4. **Node engines 最低版本**：发布包 `engines` 推荐 `>=22.12.0`（满足运行时 `commander 15`）；开发/CI 推荐 Node 22.18+ 或 24.11+（满足 `tsup 9`/`vitest 4`）；是否接受放弃 Node 18/20 用户？如必须保留旧 Node，需要改为锁定旧 commander 等依赖，需另评估。
5. **产物扩展名**：推荐 `type: module` + tsup 输出 `.js`（保持 `bin: dist/index.js`、`src/index.ts:30` 路径不变）；还是输出 `.mjs` 并同步所有路径？
6. **TS 7 策略**：确认 TypeScript 7 生态暂缓（保留 TS 6 最新补丁、Dependabot 大版本 ignore/人工 gate），待 `typescript-eslint`/`eslint-config-cmyr` 等兼容再升级？
7. **工具链升级范围**：是否把 `ora 5→10`、`@semantic-release/*` 大版本、`@types/inquirer 10` 一并纳入 P3，还是只做 ESM/plop/ESLint/Vitest/TS 必需项？
8. **模板相关依赖**：是否顺带更新 `src/utils/dependencies.ts` 中模板生成器注入的旧常见依赖（`fs-extra ^10`、`@types/fs-extra ^9`、`dayjs ^1.9.6` 等），还是保持本轮只做 CLI 自身？
9. **外部模板命名**：已同步修正为 `spring-boot-latest-template`，保留 `spring-boot-v3-template` 旧名别名兼容。

## 七、验证与评审清单

- [x] 方案获用户确认后，P0 先同步 `origin/master`（`bd08a11`/v1.47.0）并创建分支。
- [x] 每个阶段独立提交（中文 Conventional Commits），先通过本地 `pnpm` 质量门与独立 `code-reviewer` Review Gate。
- [x] ESM 阶段验收：产物无 CJS `require`、`node dist/index.js` 可运行、`ct create` 完整冒烟、`npm pack` 可安装、Node 22.18+/24.11+ & Windows 兼容。
- [ ] beta 预览验证通过并获用户确认后才合并 master 发布 2.0.0；所有 push 触发的 CI/Release 工作流监控至终态。
- [x] 出现阻塞时按阶段 revert/修复，不 force push，不绕过发布/审查门禁。

// 定义UnwrapPromise类型操作符
export type UnwrapPromise<T> = T extends Promise<infer U> ? U : T

export interface Package {
    name: string
    version: string
    description: string
    author: string
    private: boolean
    license: string
    main: string
    bin?: Record<string, string>
    files: string[]
    scripts: Record<string, string>
    devDependencies: Record<string, string | undefined>
    dependencies: Record<string, string | undefined>
    engines: Record<string, string>
    homepage: string
    bugs: Record<string, string>
    repository?: {
        type?: string
        url?: string
        [k: string]: unknown
    }
    config: Record<string, unknown>
    publishConfig?: {
        access?: string
        [k: string]: unknown
    }
    type: string
    [k: string]: unknown
}

export type IPackage = Partial<Package>

export interface InitAnswers {
    /**
     * 项目名称
     */
    name: string
    /**
     * 项目介绍
     */
    description: string
    /**
     * 作者
     */
    author: string
    /**
     * 开源协议
     */
    license: string
    /**
     * 关键词
     */
    keywords: string[]
    /**
     * 项目模板
     */
    template: string

    /**
     * 遵循的js模块规范，esm/cjs
     */
    jsModuleType: string
    /**
     * 是否开源
     */
    isOpenSource: boolean
    /**
     * 是否初始化远程 repo
     */
    isInitRemoteRepo: boolean
    /**
     * 远程 repo 地址
     */
    gitRemoteUrl: string

    /**
     * 是否发布到 npm
     */
    isPublishToNpm: boolean

    /**
     * 是否移除 github-dependabot，闭源的情况下默认移除
     */
    isRemoveDependabot: boolean
    /**
     * 是否初始化 README，仅开源的情况下初始化
     */
    isInitReadme: boolean
    /**
     * 是否初始化 贡献指南，仅开源的情况下初始化
     */
    isInitContributing: boolean
    /**
     * 是否初始化 husky
     */
    isInitHusky: boolean
    /**
     * 是否初始化 semantic-release
     */
    isInitSemanticRelease: boolean
    /**
     * 是否初始化测试
     */
    isInitTest: string
    /**
     * 是否启用赞助
     */
    isEnableSupport?: boolean
    /**
     * 是否启用 Star History
     */
    isEnableStarHistory: boolean

    /**
     * 是否移除 yarn
     */
    isRemoveYarn: boolean
    /**
     *初始化 Docker
    */
    isInitDocker: boolean
    /**
     * 需要安装的 常见依赖
    */
    commonDependencies: string[]

    /**
     * 是否为私域包？即使用自己的用户名
     */
    isPrivateScopePackage: boolean
    /**
     * 私域的名称，默认为 npm 用户名
     */
    scopeName: string

    /**
     * 是否初始化 AI 开发配置
     */
    isInitAI: boolean
    /**
     * 要初始化的 AI 工具列表
     */
    aiTools: ('claude' | 'copilot' | 'cursor' | 'windsurf' | 'codex' | 'gemini-cli' | 'opencode')[]
    /**
     * 是否启用 AI 引导模式
     */
    isAIAssisted: boolean
    /**
     * AI 引导的用户输入（项目功能描述）
     */
    aiUserInput?: string
    /**
     * AI 生成的候选名称列表
     */
    aiGeneratedNames?: string[]
    /**
     * AI 生成的项目描述
     */
    aiGeneratedDescription?: string
    /**
     * AI 生成的关键词
     */
    aiGeneratedKeywords?: string[]
    /**
     * AI 推荐的模板
     */
    aiRecommendedTemplate?: string
    /**
     * AI 生成的项目简介（创作性内容）
     */
    aiGeneratedSummary?: AIProjectSummary

    [k: string]: unknown
}

export interface NodeIndexItem {
    version: string
    date: string
    files: string[]
    npm: string
    v8: string
    uv: string
    zlib: string
    openssl: string
    modules: string
    lts: boolean
    security: boolean
}

export type NodeIndexJson = NodeIndexItem[]

export type TemplateMeta = {
    /**
     * 模板名称
     */
    name: string
    /**
    * 主要开发语言
    */
    language: 'javascript' | 'typescript' | 'react' | 'vue' | 'java' | 'golang' | 'python'
    /**
     * 运行时
     */
    runtime: 'nodejs' | 'browser' | 'java' | 'golang' | 'python'
    /**
     * Vue 版本，非 Vue 项目为0
     */
    vueVersion?: 0 | 2 | 3

    /**
     * Java 版本，非 Java 项目为0
     */
    javaVersion?: 0 | 8 | 17 | 21
    /**
     * 是否支持使用 Docker
     */
    docker?: boolean
    /**
     * 是否支持发布到 npm
     */
    npm?: boolean
    /**
     * 优先级
     */
    priority?: number
    /**
     * 标签
     */
    tags?: string[]
}

export type TemplateCliConfig = {
    GITHUB_TOKEN: string
    GITEE_TOKEN: string
    GITHUB_USERNAME: string
    GITEE_USERNAME: string
    AFDIAN_USERNAME: string
    PATREON_USERNAME: string
    WEIBO_USERNAME: string
    TWITTER_USERNAME: string
    NPM_USERNAME: string
    DOCKER_USERNAME: string
    DOCKER_PASSWORD: string
    CONTACT_EMAIL: string
    /**
     * @deprecated 由于 npm 的安全机制修改，所以不再需要设置 NPM_TOKEN 了
     */
    NPM_TOKEN: string
    /**
     * AI API 基础地址，兼容 OpenAI Chat Completions 格式
     */
    AI_API_BASE?: string
    /**
     * AI API 密钥
     */
    AI_API_KEY?: string
    /**
     * AI 模型名称
     */
    AI_MODEL?: string
    /**
     * AI 技能资产仓库（快照模式下载源），默认 CaoMeiYouRen/cmyr-skills-agents
     */
    AI_SKILLS_REPOSITORY?: string
    /**
     * AI 技能资产本地路径（配置后优先使用本地路径，跳过下载）
     */
    AI_SKILLS_LOCAL_PATH?: string
}

export type ProjectPrerequisite = {
    name: string
    value: string
}

export interface ProjectInfo extends InitAnswers {
    keywords: string[]
    currentYear: number
    version: string
    authorWebsite: string
    homepage: string
    demoUrl: string
    gitUrl: string
    repositoryUrl: string
    issuesUrl: string
    contributingUrl: string
    githubUsername: string
    authorName: string
    authorGithubUsername: string
    engines: Record<string, string>
    licenseName: string
    licenseUrl: string
    documentationUrl: string
    isGithubRepos: boolean
    installCommand: string
    startCommand?: string
    usage?: string
    devCommand?: string
    buildCommand?: string
    testCommand?: string
    lintCommand?: string
    commitCommand?: string
    isJSProject: boolean
    packageManager: string
    isProjectOnNpm: boolean
    packageName: string
    projectName: string
    projectVersion: string
    projectDocumentationUrl: string
    projectDescription: string
    projectHomepage: string
    projectDemoUrl: string
    projectPrerequisites: ProjectPrerequisite[]
    discussionsUrl: string
    pullRequestsUrl: string
    giteeUsername?: string
    afdianUsername?: string
    patreonUsername?: string
    weiboUsername?: string
    twitterUsername?: string
    npmUsername?: string
    dockerUsername?: string
    dockerPassword?: string
    templateMeta: TemplateMeta
    mainFile?: string
    contactEmail?: string
    npmToken?: string
}

export type GiteeRepo = {
    access_token: string
    name: string
    description: string
    private: boolean
}

export type GithubRepo = {
    name: string
    description: string
    private: boolean
}

export type GithubTopics = {
    owner: string
    repo: string
    topics: string[]
}

export type GetARepositoryPublicKeyRequest = {
    owner: string
    repo: string
}

export type CreateOrUpdateARepositorySecretRequest = {
    owner: string
    repo: string
    secret_name: string
    secret_value: string
}

export type CreateGithubRepoRulesRequest = {
    owner: string
    repo: string
    name: string
    target: string
    enforcement: string
    source_type?: string
    conditions?: any
    rules?: any[]
    bypass_actors?: any[]
}

/**
 * AI 项目建议
 */
export interface AIProjectSuggestion {
    names: string[]
    description: string
    keywords: string[]
    template: string
}

/**
 * AI 生成的项目简介（创作性内容）
 */
export interface AIProjectSummary {
    /**
     * 项目简介（README 引言用）
     */
    summary: string
    /**
     * 主要特性列表
     */
    features: string[]
}

/**
 * AI 完成请求
 */
export interface AICompletionRequest {
    prompt: string
    apiKey?: string
    apiBase?: string
    model?: string
    temperature?: number
}

/**
 * AI 技能资产源配置
 */
export interface AiSourceConfig {
    /**
     * 源类型：github=远程仓库，local=本地路径
     */
    type: 'github' | 'local'
    /**
     * GitHub 仓库名（如 CaoMeiYouRen/cmyr-skills-agents）
     */
    repository?: string
    /**
     * 本地路径（type 为 local 时必填）
     */
    localPath?: string
}

/**
 * AI 基建 L0 精选清单（对应资产仓库 manifest.json 的 l0Selection）
 */
export interface AiL0Selection {
    files: string[]
    skills: string[]
    agents: string[]
}

/**
 * AI 基建链接记录
 */
export interface AiScaffoldingLink {
    /**
     * 链接相对路径（如 .claude/skills）
     */
    linkRelPath: string
    /**
     * 目标相对路径（如 .github/skills）
     */
    targetRelPath: string
    /**
     * 实际使用的链接方式
     */
    method: 'symlink' | 'junction' | 'copy'
}

/**
 * AI 基建植入清单（写入目标项目 .ai/manifest.json）
 */
export interface AiScaffoldingManifest {
    version: number
    /**
     * 植入时间
     */
    generatedAt: string
    /**
     * 资产来源
     */
    source: AiSourceConfig & {
        /**
         * 来源 commit，github 源时可能为 null（获取失败）
         */
        commit?: string | null
    }
    /**
     * L0 精选清单
     */
    l0Selection: AiL0Selection
    /**
     * 跨 agent 链接记录
     */
    links: AiScaffoldingLink[]
    /**
     * 快照文件哈希（相对项目根路径 -> sha256）
     */
    hashes: Record<string, string>
}

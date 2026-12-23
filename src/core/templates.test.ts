import path from 'path'
import fs from 'fs-extra'
import ejs from 'ejs'
import { describe, expect, it } from 'vitest'
import { getTemplateMeta } from '@/utils/template'

const templatesDir = path.resolve('templates')

describe('模板脚手架配置', () => {
    it('Java Dockerfile 使用 Gradle 8.14.9 与 JDK 21 镜像', async () => {
        const template = await fs.readFile(path.join(templatesDir, 'java/Dockerfile.ejs'), 'utf8')
        const dockerfile = ejs.render(template, { javaVersion: 21 })
        expect(dockerfile).toContain('gradle:8.14.9-jdk21')
        expect(dockerfile).toContain('eclipse-temurin:21-jre-alpine')
        expect(dockerfile).not.toContain('gradle:8.5.0')
    })

    it('Node Dockerfile 使用固定基础镜像与新版 @vercel/nft', async () => {
        const dockerfile = await fs.readFile(path.join(templatesDir, 'Dockerfile'), 'utf8')
        expect(dockerfile).toContain('caomeiyouren/alpine-nodejs:26.15.1-alpine3.23')
        expect(dockerfile).toContain('caomeiyouren/alpine-nodejs-minimize:26.15.1-alpine3.23')
        expect(dockerfile).toContain('@vercel/nft@1.11.23')
        expect(dockerfile).toContain('fs-extra@11.4.1')
        expect(dockerfile).not.toContain('@vercel/nft@0.24.4')
        expect(dockerfile).not.toContain(':latest')
    })

    it('vitest 模板兼容 ESM 与 CJS 项目', async () => {
        const config = await fs.readFile(path.join(templatesDir, 'vitest.config.ts'), 'utf8')
        expect(config).toContain('fileURLToPath')
        expect(config).toContain('import.meta.url')
        expect(config).not.toContain('__dirname')
    })

    it('spring-boot 模板元数据对齐 Java 21 并兼容旧模板名', () => {
        const meta = getTemplateMeta('spring-boot-latest-template')
        expect(meta.javaVersion).toBe(21)
        expect(meta.tags).toContain('spring-boot')
        expect(getTemplateMeta('spring-boot-v3-template').name).toBe('spring-boot-latest-template')
    })
})

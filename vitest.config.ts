import path from 'path'
import { fileURLToPath } from 'url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
    test: {
        globals: true,
        environment: 'node',
        coverage: {
            exclude: ['dist/**', 'node_modules/**', 'templates/**', 'scripts/**'],
        },
        server: {
            deps: {
                inline: ['libsodium-wrappers'],
            },
        },
    },
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
    },
    root: path.resolve('./'),
})

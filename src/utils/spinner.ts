import ora, { type Ora, type Options, type PersistOptions } from 'ora'

export type Spinner = Pick<Ora, 'text' | 'start' | 'succeed' | 'fail' | 'stop' | 'stopAndPersist'>

type SpinnerState = 'idle' | 'active' | 'paused' | 'stopped'

let activeSpinner: ManagedSpinner | null = null
const pausedSpinners: ManagedSpinner[] = []

function setActiveSpinner(instance: ManagedSpinner | null) {
    activeSpinner = instance
}

/**
 * 统一管理 ora spinner，保证同一时刻仅有一个活动 spinner。
 * 嵌套调用时暂停外层 spinner，内层结束后恢复外层，避免 ora 10 输出并发告警与画面错乱。
 */
class ManagedSpinner {
    private raw: Ora
    private state: SpinnerState = 'idle'

    constructor(options?: string | Options) {
        this.raw = ora(options)
    }

    get text() {
        return this.raw.text
    }

    set text(value: string) {
        this.raw.text = value
    }

    start(text?: string): Spinner {
        if (this.state === 'active') {
            this.raw.start(text)
            return this as unknown as Spinner
        }
        if (this.state === 'stopped') {
            this.state = 'idle'
        }
        if (this.state === 'paused') {
            const index = pausedSpinners.indexOf(this)
            if (index !== -1) {
                pausedSpinners.splice(index, 1)
            }
        }
        if (activeSpinner && activeSpinner !== this) {
            activeSpinner.pause()
        }
        this.state = 'active'
        setActiveSpinner(this)
        this.raw.start(text)
        return this as unknown as Spinner
    }

    succeed(text?: string): Spinner {
        this.raw.succeed(text)
        this.finish()
        return this as unknown as Spinner
    }

    fail(text?: string): Spinner {
        this.raw.fail(text)
        this.finish()
        return this as unknown as Spinner
    }

    stop(): Spinner {
        if (typeof this.raw.stop === 'function') {
            this.raw.stop()
        }
        this.finish()
        return this as unknown as Spinner
    }

    stopAndPersist(options?: PersistOptions): Spinner {
        this.raw.stopAndPersist(options)
        this.finish()
        return this as unknown as Spinner
    }

    private pause() {
        if (this.state !== 'active') {
            return
        }
        if (typeof this.raw.stop === 'function') {
            this.raw.stop()
        }
        this.state = 'paused'
        if (activeSpinner === this) {
            setActiveSpinner(null)
        }
        pausedSpinners.push(this)
    }

    private finish() {
        if (activeSpinner === this) {
            setActiveSpinner(null)
            this.state = 'stopped'
            this.resumePrevious()
            return
        }
        const index = pausedSpinners.indexOf(this)
        if (index !== -1) {
            pausedSpinners.splice(index, 1)
        }
        this.state = 'stopped'
    }

    private resumePrevious() {
        while (pausedSpinners.length > 0) {
            const previous = pausedSpinners.pop()
            if (!previous) {
                return
            }
            if (previous.state !== 'paused') {
                continue
            }
            previous.state = 'active'
            setActiveSpinner(previous)
            previous.raw.start()
            return
        }
    }
}

export default function spinner(options?: string | Options): Spinner {
    return new ManagedSpinner(options) as unknown as Spinner
}

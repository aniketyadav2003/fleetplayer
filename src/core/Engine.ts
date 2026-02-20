export class Engine {
    private mediaSource: MediaSource | null = null;
    private videoElement: HTMLVideoElement;
    private sourceBuffer: SourceBuffer | null = null;
    private queue: ArrayBuffer[] = [];
    private isUpdating = false;
    private sourceOpenPromise: Promise<void> | null = null;

    constructor(videoElement: HTMLVideoElement) {
        this.videoElement = videoElement;
    }

    public async prepare() {
        this.reset();
        this.mediaSource = new MediaSource();
        this.videoElement.src = URL.createObjectURL(this.mediaSource);

        this.sourceOpenPromise = new Promise((resolve) => {
            if (this.mediaSource!.readyState === 'open') {
                resolve();
            } else {
                this.mediaSource!.addEventListener('sourceopen', () => {
                    console.log('[Engine] MediaSource opened');
                    resolve();
                }, { once: true });
            }
        });
        await this.sourceOpenPromise;
    }

    public reset() {
        this.queue = [];
        this.isUpdating = false;
        if (this.sourceBuffer) {
            try {
                this.mediaSource?.removeSourceBuffer(this.sourceBuffer);
            } catch (e) { }
            this.sourceBuffer = null;
        }
        if (this.videoElement.src.startsWith('blob:')) {
            URL.revokeObjectURL(this.videoElement.src);
            this.videoElement.src = '';
        }
    }

    public async initSourceBuffer(mimeType: string) {
        if (!this.sourceOpenPromise) await this.prepare();
        else await this.sourceOpenPromise;

        if (!this.sourceBuffer) {
            try {
                if (MediaSource.isTypeSupported(mimeType)) {
                    this.sourceBuffer = this.mediaSource!.addSourceBuffer(mimeType);
                    this.sourceBuffer.addEventListener('updateend', () => {
                        this.isUpdating = false;
                        this.processQueue();
                    });
                } else {
                    console.error(`[Engine] Codec ${mimeType} not supported`);
                }
            } catch (e) {
                console.error('[Engine] SourceBuffer creation failed', e);
            }
        }
    }

    public appendBuffer(data: ArrayBuffer) {
        this.queue.push(data);
        this.processQueue();
    }

    private processQueue() {
        if (this.isUpdating || this.queue.length === 0 || !this.sourceBuffer || this.sourceBuffer.updating) {
            return;
        }

        const data = this.queue.shift();
        if (data) {
            this.isUpdating = true;
            try {
                this.sourceBuffer.appendBuffer(data);
            } catch (e) {
                this.isUpdating = false;
                console.error('[Engine] Buffer append failed', e);
            }
        }
    }

    public getBufferRange() {
        if (!this.sourceBuffer) return [];
        const ranges = [];
        for (let i = 0; i < this.sourceBuffer.buffered.length; i++) {
            ranges.push({
                start: this.sourceBuffer.buffered.start(i),
                end: this.sourceBuffer.buffered.end(i)
            });
        }
        return ranges;
    }

    public isReady(): boolean {
        return !!this.sourceBuffer;
    }
}

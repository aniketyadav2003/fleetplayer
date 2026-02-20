export class PredictionEngine {
    private throughputSamples: number[] = [];
    private maxSamples = 10;

    public addSample(bytes: number, durationMs: number) {
        if (durationMs <= 0) return;
        const bps = (bytes * 8) / (durationMs / 1000);
        this.throughputSamples.push(bps);
        if (this.throughputSamples.length > this.maxSamples) {
            this.throughputSamples.shift();
        }
    }

    public getAverageBandwidth(): number {
        if (this.throughputSamples.length === 0) return 2000000; // Default 2Mbps
        return this.throughputSamples.reduce((a, b) => a + b, 0) / this.throughputSamples.length;
    }

    public getOptimalLevel(levels: any[]): number {
        if (levels.length === 0) return 0;
        const bw = this.getAverageBandwidth() * 0.8; // 20% safety margin
        let optimal = 0;
        for (let i = 0; i < levels.length; i++) {
            if (levels[i].bitrate <= bw) {
                optimal = i;
            } else {
                break;
            }
        }
        return optimal;
    }
}

import { Engine } from "../core/Engine";
import { HLSParser } from "./HLSParser";
import type { Level, Segment } from "../types/index";
import { PredictionEngine } from "../prediction/PredictionEngine";

export class StreamController {
    private engine: Engine;
    private worker: Worker;
    private predictor: PredictionEngine;
    private levels: Level[] = [];
    private segments: Segment[] = [];

    private currentIndex = 0;
    private currentLevelIndex = 0;
    private manualLevelIndex = -1; // -1 means AUTO
    private isStreaming = false;
    private targetBufferAhead = 15;
    private videoElement: HTMLVideoElement;
    private onLoadingStateChange?: (isLoading: boolean) => void;
    private isFetching = false;
    private loadId = 0;
    private hasAppendedInit = false;
    private useNative = false;

    constructor(videoElement: HTMLVideoElement, engine: Engine, onLoading?: (isLoading: boolean) => void) {
        this.videoElement = videoElement;
        this.engine = engine;
        this.predictor = new PredictionEngine();
        this.onLoadingStateChange = onLoading;

        this.worker = new Worker(new URL('../workers/streamer.worker.ts', import.meta.url), { type: 'module' });

        this.worker.onmessage = (e) => {
            const { type, payload } = e.data;
            if (payload.loadId !== this.loadId || this.useNative) return;

            if (type === 'SEGMENT_LOADED') {
                this.isFetching = false;
                this.predictor.addSample(payload.data.byteLength, payload.duration);
                this.engine.appendBuffer(payload.data);

                if (payload.isInit) {
                    this.hasAppendedInit = true;
                    this.checkBuffer();
                } else {
                    this.currentIndex++;
                    this.checkBuffer();
                }

                this.updateLoadingState();
                this.adaptQuality();
            }
        };

        this.videoElement.addEventListener('timeupdate', () => {
            if (!this.useNative) this.checkBuffer();
        });
        this.videoElement.addEventListener('seeking', () => {
            if (!this.useNative) this.handleSeek();
        });
    }

    public async load(url: string) {
        this.loadId++;
        this.onLoadingStateChange?.(true);
        this.stop();

        if (this.videoElement.canPlayType('application/vnd.apple.mpegurl')) {
            this.useNative = true;
            this.videoElement.src = url;
            return;
        }

        try {
            this.useNative = false;
            await this.engine.prepare();

            const response = await fetch(url);
            const manifest = await response.text();

            if (manifest.includes('#EXT-X-STREAM-INF')) {
                this.levels = HLSParser.parseMaster(manifest, url);
                this.currentLevelIndex = 0;
                await this.loadManifestForLevel(this.currentLevelIndex);
            } else {
                this.segments = HLSParser.parsePlaylist(manifest, url, 0, 0);
            }

            await this.engine.initSourceBuffer('video/mp4; codecs="avc1.42E01E, mp4a.40.2"');
            this.isStreaming = true;
            this.checkBuffer();
        } catch (e) {
            console.error('[StreamController] Load failed', e);
            this.onLoadingStateChange?.(false);
        }
    }

    public stop() {
        this.isStreaming = false;
        this.currentIndex = 0;
        this.isFetching = false;
        this.segments = [];
        this.hasAppendedInit = false;
        this.engine.reset();
    }

    public setQuality(levelIndex: number) {
        if (levelIndex < -1 || levelIndex >= this.levels.length) return;
        this.manualLevelIndex = levelIndex;
        if (levelIndex !== -1) {
            this.currentLevelIndex = levelIndex;
            // In a full implementation, we might clear buffer and reload here
        }
    }

    public getCurrentBitrate() {
        return this.levels[this.currentLevelIndex]?.bitrate || 0;
    }

    public getCurrentLevel() {
        return this.currentLevelIndex;
    }

    public getLevels() {
        return this.levels;
    }

    private async loadManifestForLevel(levelIdx: number) {
        const response = await fetch(this.levels[levelIdx].uri);
        const content = await response.text();
        this.segments = HLSParser.parsePlaylist(content, this.levels[levelIdx].uri, levelIdx, this.levels[levelIdx].bitrate);
    }

    private checkBuffer() {
        if (!this.isStreaming || this.isFetching || this.currentIndex >= this.segments.length || !this.engine.isReady() || this.useNative) return;

        if (this.segments[0]?.initUri && !this.hasAppendedInit) {
            this.fetchInitSegment(this.segments[0].initUri);
            return;
        }

        const currentTime = this.videoElement.currentTime;
        const virtualEnd = this.currentIndex > 0 ? this.segments[this.currentIndex - 1].endTime : 0;

        if (virtualEnd - currentTime < this.targetBufferAhead) {
            this.fetchNextSegment();
        }
    }

    private fetchInitSegment(uri: string) {
        this.isFetching = true;
        this.worker.postMessage({
            type: 'FETCH_SEGMENT',
            payload: { url: uri, isInit: true, loadId: this.loadId }
        });
    }

    private fetchNextSegment() {
        if (this.currentIndex < this.segments.length) {
            this.isFetching = true;
            const segment = this.segments[this.currentIndex];
            this.worker.postMessage({
                type: 'FETCH_SEGMENT',
                payload: { url: segment.uri, index: this.currentIndex, loadId: this.loadId }
            });
        }
    }

    private updateLoadingState() {
        if (this.useNative) return;
        const buffered = this.engine.getBufferRange();
        const currentTime = this.videoElement.currentTime;
        const hasBuffer = buffered.some(r => r.start <= currentTime && r.end >= currentTime + 0.1);
        this.onLoadingStateChange?.(!hasBuffer);
    }

    private adaptQuality() {
        if (this.useNative || this.manualLevelIndex !== -1) return;
        const optimalLevel = this.predictor.getOptimalLevel(this.levels);
        if (optimalLevel !== this.currentLevelIndex) {
            this.currentLevelIndex = optimalLevel;
        }
    }

    private handleSeek() {
        if (!this.isStreaming || this.useNative) return;
        const seekTime = this.videoElement.currentTime;
        const index = this.segments.findIndex(s => s.startTime <= seekTime && s.endTime > seekTime);
        if (index !== -1) {
            this.currentIndex = index;
            this.isFetching = false;
            this.checkBuffer();
        }
    }
}

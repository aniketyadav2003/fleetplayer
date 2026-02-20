import { Engine } from "./core/Engine";
import { StreamController } from "./streaming/StreamController";
import type { PlayerConfig } from "./types/index";

/**
 * FleetPlayer - A high-performance, modular HLS video player engine.
 * framework-agnostic and lightweight.
 */
export class FleetPlayer {
    private engine: Engine;
    private controller: StreamController;
    private videoElement: HTMLVideoElement;

    /**
     * @param videoElement The HTMLVideoElement to attach the player to.
     * @param config Optional configuration for the player.
     */
    constructor(videoElement: HTMLVideoElement, config?: PlayerConfig) {
        this.videoElement = videoElement;
        this.engine = new Engine(this.videoElement);
        this.controller = new StreamController(this.videoElement, this.engine);

        if (config?.autoStart) {
            this.videoElement.autoplay = true;
        }
    }

    /**
     * Loads an HLS manifest URL (.m3u8).
     * @param url The URL of the HLS manifest.
     */
    public async load(url: string): Promise<void> {
        return this.controller.load(url);
    }

    /**
     * Resumes playback of the current stream.
     */
    public play(): void {
        this.videoElement.play();
    }

    /**
     * Pauses playback of the current stream.
     */
    public pause(): void {
        this.videoElement.pause();
    }

    /**
     * Manually sets the quality level.
     * @param levelIndex The index of the level to switch to, or -1 for Auto ABR.
     */
    public setQuality(levelIndex: number): void {
        this.controller.setQuality(levelIndex);
    }

    /**
     * Returns real-time playback and buffer statistics.
     */
    public getStats() {
        return {
            buffered: this.engine.getBufferRange(),
            bitrate: this.controller.getCurrentBitrate(),
            level: this.controller.getCurrentLevel(),
            levels: this.controller.getLevels()
        };
    }

    /**
     * Completely stops playback and cleans up all internal resources.
     */
    public destroy(): void {
        this.controller.stop();
        this.engine.reset();
    }
}

export * from "./types/index";

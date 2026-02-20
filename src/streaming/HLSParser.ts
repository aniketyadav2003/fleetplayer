import type { Level, Segment } from "../types/index";

export class HLSParser {
    public static parseMaster(content: string, baseUrl: string): Level[] {
        const levels: Level[] = [];
        const lines = content.split('\n');
        let currentLevel: Partial<Level> | null = null;
        let idCounter = 0;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line.startsWith('#EXT-X-STREAM-INF')) {
                const bandwidthMatch = line.match(/BANDWIDTH=(\d+)/);
                const resolutionMatch = line.match(/RESOLUTION=(\d+)x(\d+)/);
                const codecsMatch = line.match(/CODECS="([^"]+)"/);

                currentLevel = {
                    id: idCounter++,
                    bitrate: bandwidthMatch ? parseInt(bandwidthMatch[1]) : 0,
                    width: resolutionMatch ? parseInt(resolutionMatch[1]) : undefined,
                    height: resolutionMatch ? parseInt(resolutionMatch[2]) : undefined,
                };

                // We'll store the codecs in the level if we were to expand the type, 
                // but for now we just log it for debugging
                if (codecsMatch) {
                    console.log(`[HLSParser] Level ${idCounter} codecs: ${codecsMatch[1]}`);
                }
            } else if (line && !line.startsWith('#')) {
                if (currentLevel) {
                    currentLevel.uri = this.resolveUrl(baseUrl, line);
                    levels.push(currentLevel as Level);
                    currentLevel = null;
                }
            }
        }
        return levels.sort((a, b) => a.bitrate - b.bitrate);
    }

    public static parsePlaylist(content: string, baseUrl: string, levelId: number, bitrate: number): Segment[] {
        const segments: Segment[] = [];
        const lines = content.split('\n');
        let currentDuration = 5;
        let currentTime = 0;
        let initSegmentUri: string | null = null;

        const mapMatch = content.match(/#EXT-X-MAP:URI="([^"]+)"/);
        if (mapMatch) {
            initSegmentUri = this.resolveUrl(baseUrl, mapMatch[1]);
        }

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line.startsWith('#EXTINF:')) {
                const durationMatch = line.match(/#EXTINF:\s*([\d.]+)/);
                if (durationMatch) {
                    currentDuration = parseFloat(durationMatch[1]) || 5;
                }
            } else if (line && !line.startsWith('#')) {
                const segmentUri = this.resolveUrl(baseUrl, line);

                segments.push({
                    uri: segmentUri,
                    duration: currentDuration,
                    startTime: currentTime,
                    endTime: currentTime + currentDuration,
                    level: levelId,
                    bitrate: bitrate,
                    initUri: initSegmentUri
                });
                currentTime += currentDuration;
                currentDuration = 5;
            }
        }
        return segments;
    }

    private static resolveUrl(baseUrl: string, relativeUrl: string): string {
        try {
            return new URL(relativeUrl, baseUrl).href;
        } catch {
            return relativeUrl;
        }
    }
}

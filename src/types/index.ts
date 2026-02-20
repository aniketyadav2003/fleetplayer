export interface Segment {
    uri: string;
    duration: number;
    startTime: number;
    endTime: number;
    byteRange?: string;
    bitrate: number;
    level: number;
    initUri?: string | null;
}

export interface Level {
    id: number;
    bitrate: number;
    width?: number;
    height?: number;
    uri: string;
    segments: Segment[];
}

export interface PlayerConfig {
    autoStart?: boolean;
    bufferAhead?: number;
}

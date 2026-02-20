// Web Worker for off-main-thread processing

const workerScope = self as unknown as DedicatedWorkerGlobalScope;

console.log('[Worker] Streamer worker initialized');

workerScope.onmessage = async (e: MessageEvent) => {
    const { type, payload } = e.data;

    switch (type) {
        case 'FETCH_SEGMENT':
            try {
                const startTime = performance.now();
                const response = await fetch(payload.url);
                if (!response.ok) throw new Error(`HTTP ${response.status}`);

                const segmentData = await response.arrayBuffer();
                const duration = performance.now() - startTime;

                workerScope.postMessage({
                    type: 'SEGMENT_LOADED',
                    payload: {
                        data: segmentData,
                        url: payload.url,
                        index: payload.index,
                        duration: duration,
                        loadId: payload.loadId,
                        isInit: payload.isInit // Pass back the init flag
                    }
                }, [segmentData]);
            } catch (err) {
                console.error('[Worker] Fetch failed', err);
                // Even on error, we might want to signal back to avoid hanging, but for now log it.
            }
            break;
    }
};

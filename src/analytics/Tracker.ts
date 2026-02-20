export class Tracker {
    private events: any[] = [];

    public track(event: string, data: any = {}) {
        const payload = {
            event,
            timestamp: Date.now(),
            ...data
        };
        this.events.push(payload);
        console.log(`[Analytics] ${event}`, payload);

        // In a real app, we would batch and send to a server
        if (this.events.length > 10) {
            this.flush();
        }
    }

    private flush() {
        // Send to API
        this.events = [];
    }
}

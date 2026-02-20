export class PlayerUI {
    private video: HTMLVideoElement;
    private playBtn!: HTMLButtonElement;
    private backwardBtn!: HTMLButtonElement;
    private forwardBtn!: HTMLButtonElement;
    private volumeSlider!: HTMLInputElement;
    private progressBar!: HTMLElement;
    private progressContainer!: HTMLElement;
    private timeDisplay!: HTMLElement;
    private loader!: HTMLElement;

    constructor(_containerId: string, videoElement: HTMLVideoElement) {
        this.video = videoElement;
        this.render();
        this.initEventListeners();
        this.initKeyboardShortcuts();
    }

    private render() {
        const overlay = document.getElementById('ui-layer')!;
        overlay.innerHTML = `
            <div class="loader-container" id="player-loader">
                <div class="spinner"></div>
                <div class="loader-text">Buffering...</div>
            </div>
            <div class="controls-bar">
                <button class="control-btn" id="backward-10" title="Backward 10s">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M11 18V6l-8.5 6 8.5 6zm.5-6l8.5 6V6l-8.5 6z"/>
                    </svg>
                </button>
                
                <button class="play-pause-btn" id="play-pause">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M8 5v14l11-7z"/>
                    </svg>
                </button>

                <button class="control-btn" id="forward-10" title="Forward 10s">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z"/>
                    </svg>
                </button>

                <div class="progress-container" id="progress-container">
                    <div class="progress-bar" id="progress-bar"></div>
                </div>
                
                <div class="time-display" id="time-display">00:00 / 00:00</div>

                <div class="volume-container">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
                    </svg>
                    <input type="range" class="volume-slider" id="volume-slider" min="0" max="1" step="0.05" value="1">
                </div>
            </div>
        `;

        this.playBtn = document.getElementById('play-pause') as HTMLButtonElement;
        this.backwardBtn = document.getElementById('backward-10') as HTMLButtonElement;
        this.forwardBtn = document.getElementById('forward-10') as HTMLButtonElement;
        this.volumeSlider = document.getElementById('volume-slider') as HTMLInputElement;
        this.progressBar = document.getElementById('progress-bar')!;
        this.progressContainer = document.getElementById('progress-container')!;
        this.timeDisplay = document.getElementById('time-display')!;
        this.loader = document.getElementById('player-loader')!;
    }

    public setLoading(isLoading: boolean) {
        if (isLoading) {
            this.loader.classList.add('active');
        } else {
            this.loader.classList.remove('active');
        }
    }

    private initEventListeners() {
        this.playBtn.addEventListener('click', () => this.togglePlay());

        this.backwardBtn.addEventListener('click', () => this.seek(-10));
        this.forwardBtn.addEventListener('click', () => this.seek(10));

        this.volumeSlider.addEventListener('input', () => {
            this.video.volume = parseFloat(this.volumeSlider.value);
        });

        this.video.addEventListener('timeupdate', () => {
            if (this.video.duration > 0 && isFinite(this.video.duration)) {
                const percent = (this.video.currentTime / this.video.duration) * 100;
                this.progressBar.style.width = `${percent}%`;
            }
            this.updateTimeDisplay();
        });

        this.progressContainer.addEventListener('click', (e) => {
            if (this.video.duration > 0 && isFinite(this.video.duration)) {
                const rect = this.progressContainer.getBoundingClientRect();
                const pos = (e.clientX - rect.left) / rect.width;
                const targetTime = pos * this.video.duration;
                if (isFinite(targetTime)) {
                    this.video.currentTime = targetTime;
                }
            }
        });

        // Sync volume slider if video volume changes externally
        this.video.addEventListener('volumechange', () => {
            this.volumeSlider.value = this.video.volume.toString();
        });
    }

    private initKeyboardShortcuts() {
        window.addEventListener('keydown', (e) => {
            // Only handle if not typing in an input
            if (document.activeElement?.tagName === 'INPUT') return;

            switch (e.code) {
                case 'Space':
                    e.preventDefault();
                    this.togglePlay();
                    break;
                case 'ArrowLeft':
                    e.preventDefault();
                    this.seek(-10);
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    this.seek(10);
                    break;
            }
        });
    }

    private togglePlay() {
        if (this.video.paused) {
            const playPromise = this.video.play();
            if (playPromise !== undefined) {
                playPromise.then(() => {
                    this.updateIcons(true);
                }).catch(error => {
                    console.warn('[PlayerUI] Playback interrupted or failed:', error);
                    this.updateIcons(false);
                });
            }
        } else {
            this.video.pause();
            this.updateIcons(false);
        }
    }

    private seek(seconds: number) {
        this.video.currentTime = Math.max(0, Math.min(this.video.duration, this.video.currentTime + seconds));
    }

    private updateIcons(isPlaying: boolean) {
        this.playBtn.innerHTML = isPlaying
            ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>'
            : '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
    }

    private updateTimeDisplay() {
        const current = this.formatTime(this.video.currentTime);
        const total = this.formatTime(this.video.duration || 0);
        this.timeDisplay.innerText = `${current} / ${total}`;
    }

    private formatTime(seconds: number): string {
        const min = Math.floor(seconds / 60);
        const sec = Math.floor(seconds % 60);
        return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
    }
}

import './style.css';
import { FleetPlayer } from './index';
import { PlayerUI } from './ui/PlayerUI';

class DemoApp {
  private player: FleetPlayer;
  private ui: PlayerUI;

  constructor() {
    const videoElement = document.getElementById('video-element') as HTMLVideoElement;

    // 1. Initialize the headless core
    this.player = new FleetPlayer(videoElement, {
      autoStart: true,
      bufferAhead: 15
    });

    // 2. Initialize the optional UI wrapper
    // The UI interacts with the video element and the player API
    this.ui = new PlayerUI('fleet-player', videoElement);

    this.initDemoControls();
    console.log('[Demo] FleetPlayer Library Initialized');
  }

  private initDemoControls() {
    const loadBtn = document.getElementById('load-btn');
    const urlInput = document.getElementById('manifest-url') as HTMLInputElement;

    loadBtn?.addEventListener('click', async () => {
      const url = urlInput.value;
      if (url) {
        this.ui.setLoading(true);
        await this.player.load(url);
        this.ui.setLoading(false);
      }
    });

    // Demonstrate public API usage
    window.addEventListener('keydown', (e) => {
      if (e.key === 's') {
        console.log('Current Stats:', this.player.getStats());
      }
    });
  }
}

new DemoApp();

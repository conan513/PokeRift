
class AudioService {
  private music: HTMLAudioElement | null = null;
  private muted: boolean = false;
  private unlocked: boolean = false;

  private tracks = {
    title: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    world: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    battle: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
  };

  private sfx = {
    click: 'https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3',
    encounter: 'https://assets.mixkit.co/active_storage/sfx/2578/2578-preview.mp3',
    hit: 'https://assets.mixkit.co/active_storage/sfx/2573/2573-preview.mp3',
    faint: 'https://assets.mixkit.co/active_storage/sfx/2580/2580-preview.mp3',
    catch: 'https://assets.mixkit.co/active_storage/sfx/2575/2575-preview.mp3'
  };

  unlock() {
    this.unlocked = true;
  }

  playMusic(type: keyof typeof this.tracks) {
    if (this.muted || !this.unlocked) return;
    
    if (this.music) {
      if (this.music.src.includes(this.tracks[type])) return; // Already playing
      this.music.pause();
      this.music = null;
    }

    this.music = new Audio(this.tracks[type]);
    this.music.loop = true;
    this.music.volume = 0.2;
    this.music.play().catch(() => {
      console.warn("Audio interaction required to play music");
    });
  }

  playSFX(type: keyof typeof this.sfx) {
    if (this.muted || !this.unlocked) return;
    const sound = new Audio(this.sfx[type]);
    sound.volume = 0.4;
    sound.play().catch(() => {});
  }

  playCry(url: string | undefined) {
    if (this.muted || !this.unlocked || !url) return;
    const sound = new Audio(url);
    sound.volume = 0.5;
    sound.play().catch(() => {
        console.warn("Could not play Pokemon cry", url);
    });
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted && this.music) {
      this.music.pause();
    } else if (!this.muted && this.music) {
      this.music.play().catch(() => {});
    }
    return this.muted;
  }
}

export const audio = new AudioService();

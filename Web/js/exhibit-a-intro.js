import { FILE } from './exhibit-a-floor.js';

const shots = [
  {
    until: 4.7,
    location: 'Hutchins Hall · East entrance',
    title: 'The mock trial is in session',
    dialogue: 'Your teammate is waiting in the Quad. Follow the corridor to Classroom 100.',
    eye: [9.3, 1.68, 4.15],
    pan: -1,
    focus: [-2.1, 1.35, 3]
  },
  {
    until: 9.4,
    location: 'Classroom 100',
    title: 'Wait for the turn',
    dialogue: 'Move when the lecturer faces the screen. Use the benches to break sightlines.',
    eye: [-2, 1.69, 0.9],
    pan: -0.4,
    focus: [-4.8, 1.45, -8.25]
  },
  {
    until: 14,
    location: 'Evidence table',
    title: 'Take the maize envelope',
    dialogue: 'Bring it back through the east door and meet your teammate in the Quad.',
    eye: [FILE.x + 2.4, 2.74, FILE.z + 1.1],
    pan: -0.22,
    focus: [FILE.x, 1, FILE.z]
  }
];

export class ExhibitAIntro {
  constructor(onSkip) {
    this.panel = document.getElementById('exhibit-a-intro');
    this.location = this.panel.querySelector('[data-location]');
    this.title = this.panel.querySelector('h2');
    this.dialogue = this.panel.querySelector('[data-dialogue]');
    this.skip = this.panel.querySelector('[data-skip]');
    this.skip.onclick = onSkip;
  }

  get active() { return this.preview != null; }

  start(round) {
    // The camera sees a preview of the patrol. The live round starts fresh.
    this.preview = { ...round };
    this.elapsed = 0;
    this.shotIndex = -1;
    this.still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  }

  stop() {
    this.preview = null;
    this.panel.hidden = true;
  }

  update(dt, floor, aspect, paused) {
    this.panel.hidden = paused;
    if (paused) return true;
    this.elapsed += dt;
    const index = shots.findIndex(shot => this.elapsed < shot.until);
    if (index < 0) return false;
    const shot = shots[index];
    const start = shots[index - 1]?.until ?? 0;
    const progress = (this.elapsed - start) / (shot.until - start);
    if (index !== this.shotIndex) {
      this.shotIndex = index;
      this.location.textContent = shot.location;
      this.title.textContent = shot.title;
      this.dialogue.textContent = shot.dialogue;
    }

    this.preview.time = this.still ? (start + shot.until) / 2 : this.elapsed;
    this.preview.pace = this.preview.time * 0.49;
    floor.update(this.preview, aspect, this.still ? 0 : dt);

    const blend = this.still ? 0.5 : progress * progress * (3 - 2 * progress);
    const [x, y, z] = shot.eye;
    const camera = floor.camera;
    camera.position.set(x + shot.pan * blend, y, z);
    camera.lookAt(...shot.focus);
    return true;
  }
}

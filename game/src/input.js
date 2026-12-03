// Keyboard and mouse input controller (steering, throttle, brake, drift, and UI shortcuts).

export class InputController {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouseThrottle = false;
    this.mouseBrake = false;
    this.mouseSteerActive = false;
    this.mouseSteerVal = 0;
    this.onAction = null;

    this._onKeyDown = (e) => this.handleKeyDown(e);
    this._onKeyUp = (e) => this.handleKeyUp(e);
    this._onMouseDown = (e) => this.handleMouseDown(e);
    this._onMouseUp = (e) => this.handleMouseUp(e);
    this._onMouseMove = (e) => this.handleMouseMove(e);
    this._onContextMenu = (e) => e.preventDefault();

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('contextmenu', this._onContextMenu);
  }

  handleKeyDown(e) {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    if (!e.repeat && this.onAction) {
      if (code === 'KeyP' || code === 'Escape') this.onAction('pause');
      if (code === 'KeyR') this.onAction('restart');
      if (code === 'KeyM') this.onAction('mute');
      if (code === 'Enter') this.onAction('confirm');
    }
    this.keys.add(code);
  }

  handleKeyUp(e) {
    this.keys.delete(e.code);
  }

  handleMouseDown(e) {
    if (e.button === 0) {
      this.mouseThrottle = true;
      this.mouseSteerActive = true;
      this.updatePointerSteer(e);
    } else if (e.button === 2) {
      this.mouseBrake = true;
    }
  }

  handleMouseUp(e) {
    if (e.button === 0) {
      this.mouseThrottle = false;
      this.mouseSteerActive = false;
      this.mouseSteerVal = 0;
    } else if (e.button === 2) {
      this.mouseBrake = false;
    }
  }

  handleMouseMove(e) {
    if (this.mouseSteerActive) {
      this.updatePointerSteer(e);
    }
  }

  updatePointerSteer(e) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    const norm = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    this.mouseSteerVal = Math.max(-1, Math.min(1, norm * 1.45));
  }

  sample() {
    const up = this.keys.has('ArrowUp') || this.keys.has('KeyW') || this.mouseThrottle;
    const down = this.keys.has('ArrowDown') || this.keys.has('KeyS') || this.mouseBrake;
    const left = this.keys.has('ArrowLeft') || this.keys.has('KeyA');
    const right = this.keys.has('ArrowRight') || this.keys.has('KeyD');
    const drift = this.keys.has('Space') || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    let steer = 0;
    if (left) steer -= 1;
    if (right) steer += 1;
    if (steer === 0 && this.mouseSteerActive) {
      steer = this.mouseSteerVal;
    }

    return {
      throttle: up,
      brake: down,
      steer,
      drift,
    };
  }
}

// Unified desktop, touch, and Xbox controller input.

export class InputManager {
  constructor(elements) {
    this.el = elements;
    this.keys = new Set();
    this.moveX = 0;
    this.moveZ = 0;
    this.lookDX = 0;
    this.lookDY = 0;
    this.gamepadLookX = 0;
    this.gamepadLookY = 0;
    this.fireHeld = false;
    this.firePressed = false;
    this.aimHeld = false;
    this.jumpPressed = false;
    this.reloadPressed = false;
    this.buyPressed = false;
    this.switchPressed = false;
    this.switchTo = -1;
    this.pausePressed = false;
    this.sprintHeld = false;
    this.mouseFire = false;
    this.mouseAim = false;
    this.touchFire = false;
    this.touchAim = false;
    this.padFire = false;
    this.padAim = false;
    this.joystickX = 0;
    this.joystickY = 0;
    this.pointerLocked = false;
    this.gamepad = null;
    this.gamepadName = '';
    this.onGamepadChange = null;
    this.onPointerLockChange = null;
    this.enabled = false;
    this._skipLockMove = false;
    this._prevPadButtons = [];
    this._lookPointer = null;
    this._lookLast = { x: 0, y: 0 };
    this._joyPointer = null;
    this._padPollTimer = 0;

    this._bindKeyboard();
    this._bindMouse();
    this._bindTouch();
    this._bindButtons();
  }

  setEnabled(on) {
    this.enabled = on;
    this.lookDX = 0;
    this.lookDY = 0;
    if (!on) {
      this.keys.clear();
      this.joystickX = this.joystickY = 0;
      this.mouseFire = this.mouseAim = this.touchFire = this.touchAim = false;
      this.fireHeld = this.aimHeld = false;
      this.moveX = this.moveZ = 0;
      this._resetJoystickVisual();
    }
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (
        [
          'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown',
          'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight',
          'KeyR', 'KeyE', 'KeyQ', 'Escape', 'KeyP', 'Digit1', 'Digit2',
          'Digit3', 'Digit4', 'Digit5', 'Tab',
        ].includes(code)
      ) {
        if (this.enabled) e.preventDefault();
      }
      this.keys.add(code);
      if (code === 'Escape' || code === 'KeyP') this.pausePressed = true;
      if (!this.enabled) return;
      if (code === 'Space') this.jumpPressed = true;
      if (code === 'KeyR') this.reloadPressed = true;
      if (code === 'KeyE') this.buyPressed = true;
      if (code === 'KeyQ' || code === 'Tab') this.switchPressed = true;
      if (code === 'Digit1') this.switchTo = 0;
      if (code === 'Digit2') this.switchTo = 1;
      if (code === 'Digit3') this.switchTo = 2;
      if (code === 'Digit4') this.switchTo = 3;
      if (code === 'Digit5') this.switchTo = 4;
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseFire = false;
      this.mouseAim = false;
      this.joystickX = this.joystickY = 0;
      this._resetJoystickVisual();
    });
  }

  _bindMouse() {
    const canvas = this.el.canvas;
    canvas.addEventListener('mousedown', (e) => {
      if (!this.enabled) return;
      if (document.pointerLockElement !== canvas) {
        if (e.button === 0) {
          // Fallback for browsers/webviews where pointer lock is unavailable.
          this._fallbackDrag = true;
          this._fallbackX = e.clientX;
          this._fallbackY = e.clientY;
          this.mouseFire = true;
          this.firePressed = true;
          canvas.requestPointerLock?.();
        }
        return;
      }
      if (e.button === 0) {
        this.mouseFire = true;
        this.firePressed = true;
      }
      if (e.button === 2) this.mouseAim = true;
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        this.mouseFire = false;
        this._fallbackDrag = false;
      }
      if (e.button === 2) this.mouseAim = false;
    });
    window.addEventListener('contextmenu', (e) => {
      if (this.enabled) e.preventDefault();
    });
    window.addEventListener('mousemove', (e) => {
      if (!this.enabled) return;
      if (document.pointerLockElement === canvas) {
        // Chrome can emit one synthetic move on lock whose delta equals the
        // cursor position, which would snap the view. Drop that first event.
        if (this._skipLockMove) {
          this._skipLockMove = false;
          return;
        }
        const mx = Math.max(-160, Math.min(160, e.movementX || 0));
        const my = Math.max(-160, Math.min(160, e.movementY || 0));
        this.lookDX += mx;
        this.lookDY += my;
      } else if (this._fallbackDrag) {
        this.lookDX += e.clientX - (this._fallbackX ?? e.clientX);
        this.lookDY += e.clientY - (this._fallbackY ?? e.clientY);
        this._fallbackX = e.clientX;
        this._fallbackY = e.clientY;
      }
    });
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === canvas;
      this._fallbackDrag = false;
      this.lookDX = 0;
      this.lookDY = 0;
      this._skipLockMove = this.pointerLocked;
      if (!this.pointerLocked) {
        this.mouseFire = false;
        this.mouseAim = false;
      }
      this.onPointerLockChange?.(this.pointerLocked);
    });
  }

  _bindTouch() {
    const look = this.el.lookZone;
    if (!look) return;
    look.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      e.preventDefault();
      this._lookPointer = e.pointerId;
      this._lookLast.x = e.clientX;
      this._lookLast.y = e.clientY;
      try { look.setPointerCapture?.(e.pointerId); } catch { /* synthetic pointers */ }
    });
    look.addEventListener('pointermove', (e) => {
      if (!this.enabled || e.pointerId !== this._lookPointer) return;
      e.preventDefault();
      this.lookDX += (e.clientX - this._lookLast.x) * 1.18;
      this.lookDY += (e.clientY - this._lookLast.y) * 1.18;
      this._lookLast.x = e.clientX;
      this._lookLast.y = e.clientY;
    });
    const endLook = (e) => {
      if (e.pointerId === this._lookPointer) this._lookPointer = null;
    };
    look.addEventListener('pointerup', endLook);
    look.addEventListener('pointercancel', endLook);

    const base = this.el.joystick;
    const knob = this.el.joystickKnob;
    if (!base) return;
    const updateJoy = (e) => {
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = e.clientX - cx;
      let dy = e.clientY - cy;
      const max = rect.width * 0.34;
      const len = Math.hypot(dx, dy);
      if (len > max) {
        dx = (dx / len) * max;
        dy = (dy / len) * max;
      }
      const dead = max * 0.16;
      const mag = Math.hypot(dx, dy);
      if (mag < dead) {
        this.joystickX = 0;
        this.joystickY = 0;
      } else {
        const norm = (mag - dead) / (max - dead);
        this.joystickX = (dx / mag) * Math.min(1, norm);
        this.joystickY = -(dy / mag) * Math.min(1, norm);
      }
      if (knob) {
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
      }
    };
    base.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      e.preventDefault();
      this._joyPointer = e.pointerId;
      try { base.setPointerCapture?.(e.pointerId); } catch { /* synthetic pointers */ }
      updateJoy(e);
    });
    base.addEventListener('pointermove', (e) => {
      if (!this.enabled || e.pointerId !== this._joyPointer) return;
      e.preventDefault();
      updateJoy(e);
    });
    const endJoy = (e) => {
      if (e.pointerId !== this._joyPointer) return;
      this._joyPointer = null;
      this.joystickX = this.joystickY = 0;
      this._resetJoystickVisual();
    };
    base.addEventListener('pointerup', endJoy);
    base.addEventListener('pointercancel', endJoy);
  }

  _resetJoystickVisual() {
    if (this.el.joystickKnob) this.el.joystickKnob.style.transform = 'translate(0px, 0px)';
  }

  _bindButtons() {
    const hold = (el, onDown, onUp) => {
      if (!el) return;
      el.addEventListener('pointerdown', (e) => {
        if (!this.enabled) return;
        e.preventDefault();
        e.stopPropagation();
        try { el.setPointerCapture?.(e.pointerId); } catch { /* synthetic pointers */ }
        onDown();
      });
      const up = (e) => {
        e.preventDefault();
        onUp?.();
      };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', (e) => {
        if (e.buttons === 0) onUp?.();
      });
    };

    hold(
      this.el.fireBtn,
      () => {
        this.touchFire = true;
        this.firePressed = true;
      },
      () => {
        this.touchFire = false;
      }
    );
    hold(
      this.el.aimBtn,
      () => {
        this.touchAim = true;
      },
      () => {
        this.touchAim = false;
      }
    );
    const tap = (el, fn) => {
      if (!el) return;
      el.addEventListener('pointerdown', (e) => {
        if (!this.enabled) return;
        e.preventDefault();
        e.stopPropagation();
        fn();
      });
    };
    tap(this.el.reloadBtn, () => {
      this.reloadPressed = true;
    });
    tap(this.el.jumpBtn, () => {
      this.jumpPressed = true;
    });
    tap(this.el.buyBtn, () => {
      this.buyPressed = true;
    });
    tap(this.el.switchBtn, () => {
      this.switchPressed = true;
    });
    tap(this.el.pauseBtn, () => {
      this.pausePressed = true;
    });
  }

  _pollGamepad(dt) {
    this._padPollTimer -= dt;
    if (this._padPollTimer > 0) return;
    this._padPollTimer = 0.12;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let pad = null;
    for (const p of pads) {
      if (p && p.connected) {
        pad = p;
        break;
      }
    }
    const changed = (!!pad) !== (!!this.gamepad);
    this.gamepad = pad;
    if (changed) {
      this.gamepadName = pad ? pad.id : '';
      this.onGamepadChange?.(pad ? pad.id : null);
    }
    if (!pad) {
      this.padFire = false;
      this.padAim = false;
      this.gamepadLookX = this.gamepadLookY = 0;
      return;
    }

    const dz = (v) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84);
    const ax = dz(pad.axes[0] || 0);
    const ay = dz(pad.axes[1] || 0);
    this.gamepadLookX = dz(pad.axes[2] || 0);
    this.gamepadLookY = dz(pad.axes[3] || 0);

    const buttons = pad.buttons;
    const pressed = (i) => !!(buttons[i] && buttons[i].pressed);
    const value = (i) => (buttons[i] ? buttons[i].value : 0);
    const edge = (i) => pressed(i) && !this._prevPadButtons[i];

    if (this.enabled) {
      if (ax || ay) {
        this.joystickX = ax;
        this.joystickY = -ay;
      } else if (this._joyPointer === null) {
        // Only clear values that came from the pad.
        if (this._padMove) {
          this.joystickX = 0;
          this.joystickY = 0;
        }
      }
      this._padMove = !!(ax || ay);

      const rt = value(7);
      const lt = value(6);
      const wasPadFire = this.padFire;
      this.padFire = rt > 0.35 || pressed(7);
      if (this.padFire && !wasPadFire) this.firePressed = true;
      this.padAim = lt > 0.28 || pressed(6);

      if (edge(0)) this.jumpPressed = true;
      if (edge(1)) this.buyPressed = true;
      if (edge(2)) this.reloadPressed = true;
      if (edge(3)) this.switchPressed = true;
      if (edge(4)) this.switchTo = -2;
      if (edge(5)) this.switchTo = -3;
    } else {
      this.padFire = false;
      this.padAim = false;
      this.gamepadLookX = this.gamepadLookY = 0;
      if (this._padMove) {
        this.joystickX = this.joystickY = 0;
        this._padMove = false;
      }
    }
    // Start still works while paused so a controller can resume the run.
    if (edge(9)) this.pausePressed = true;
    this._prevPadButtons = buttons.map((b) => b.pressed);
  }

  update(dt) {
    let kx = 0;
    let kz = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kz += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kz -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
    const klen = Math.hypot(kx, kz);
    if (klen > 0) {
      kx /= klen;
      kz /= klen;
    }
    this.moveX = kx + this.joystickX;
    this.moveZ = kz + this.joystickY;
    const mlen = Math.hypot(this.moveX, this.moveZ);
    if (mlen > 1) {
      this.moveX /= mlen;
      this.moveZ /= mlen;
    }
    this.fireHeld = this.mouseFire || this.touchFire || this.padFire;
    this.aimHeld = this.mouseAim || this.touchAim || this.padAim;
    this.sprintHeld = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    this._pollGamepad(dt);
  }

  endFrame() {
    this.firePressed = false;
    this.jumpPressed = false;
    this.reloadPressed = false;
    this.buyPressed = false;
    this.switchPressed = false;
    this.switchTo = -1;
    this.pausePressed = false;
    this.lookDX = 0;
    this.lookDY = 0;
  }

  get isPad() {
    return !!this.gamepad;
  }
}

// Unified keyboard / mouse / touch input. Every HUD button is wired to a real action.

export class Input {
  constructor() {
    this.enabled = true
    this.sensitivity = 1
    this.moveX = 0
    this.moveZ = 0
    this.lookDX = 0
    this.lookDY = 0
    this.fireHeld = false
    this.aimHeld = false
    this.crouch = false
    this.sprint = false
    this.jumpQueued = false
    this.reloadQueued = false
    this.interactQueued = false
    this.switchQueued = false
    this.keys = new Set()
    this._joyId = null
    this._lookId = null
    this._lastLook = { x: 0, y: 0 }
    this._actionButtons = []
    this._bind()
  }

  _bind() {
    window.addEventListener('keydown', e => {
      if (!this.enabled) return
      const key = e.key.toLowerCase()
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'shift', 'control', 'r', 'e', 'q', 'c'].includes(key)) e.preventDefault()
      if (this.keys.has(key)) return
      this.keys.add(key)
      if (key === ' ' || key === 'spacebar') this.jumpQueued = true
      if (key === 'r') this.reloadQueued = true
      if (key === 'e' || key === 'f') this.interactQueued = true
      if (key === 'q') this.switchQueued = true
      if (key === 'c' || key === 'control') this.crouch = !this.crouch
      if (key === 'shift') this.sprint = !this.sprint
    })
    window.addEventListener('keyup', e => {
      const key = e.key.toLowerCase()
      this.keys.delete(key)
      if (key === 'shift') this.sprint = false
    })
    window.addEventListener('blur', () => this.reset())

    window.addEventListener('mousemove', e => {
      if (!this.enabled) return
      if (document.pointerLockElement) {
        this.lookDX += e.movementX * 0.0022 * this.sensitivity
        this.lookDY += e.movementY * 0.0022 * this.sensitivity
      }
    })
    window.addEventListener('mousedown', e => {
      if (!this.enabled || e.target.closest('button') || e.target.closest('.screen')) return
      if (e.button === 0) {
        if (!document.pointerLockElement && document.getElementById('hud')?.classList.contains('hidden') === false) {
          document.getElementById('game-canvas')?.requestPointerLock?.()
        }
        this.fireHeld = true
      }
      if (e.button === 2) this.aimHeld = true
    })
    window.addEventListener('mouseup', e => {
      if (e.button === 0) this.fireHeld = false
      if (e.button === 2) this.aimHeld = false
    })
    window.addEventListener('contextmenu', e => e.preventDefault())

    // Joystick
    const joy = document.getElementById('joystick')
    const knob = document.getElementById('joy-knob')
    if (joy && knob) {
      const rect = () => joy.getBoundingClientRect()
      const move = e => {
        if (this._joyId !== e.pointerId) return
        const r = rect()
        const cx = r.left + r.width / 2
        const cy = r.top + r.height / 2
        let dx = e.clientX - cx
        let dy = e.clientY - cy
        const max = r.width * 0.34
        const len = Math.hypot(dx, dy)
        if (len > max) { dx = dx / len * max; dy = dy / len * max }
        knob.style.transform = `translate(${dx}px, ${dy}px)`
        this.moveX = dx / max
        this.moveZ = dy / max
      }
      const end = e => {
        if (this._joyId !== e.pointerId) return
        this._joyId = null
        this.moveX = 0
        this.moveZ = 0
        knob.style.transform = 'translate(0px, 0px)'
      }
      joy.addEventListener('pointerdown', e => {
        if (!this.enabled) return
        e.preventDefault()
        this._joyId = e.pointerId
        joy.setPointerCapture?.(e.pointerId)
        move(e)
      })
      joy.addEventListener('pointermove', move)
      joy.addEventListener('pointerup', end)
      joy.addEventListener('pointercancel', end)
      joy.addEventListener('lostpointercapture', end)
    }

    // Look zone (right side of screen)
    const look = document.getElementById('look-zone')
    if (look) {
      look.addEventListener('pointerdown', e => {
        if (!this.enabled) return
        e.preventDefault()
        this._lookId = e.pointerId
        this._lastLook = { x: e.clientX, y: e.clientY }
        look.setPointerCapture?.(e.pointerId)
      })
      look.addEventListener('pointermove', e => {
        if (!this.enabled || this._lookId !== e.pointerId) return
        const dx = e.clientX - this._lastLook.x
        const dy = e.clientY - this._lastLook.y
        this._lastLook = { x: e.clientX, y: e.clientY }
        this.lookDX += dx * 0.0042 * this.sensitivity
        this.lookDY += dy * 0.0042 * this.sensitivity
      })
      const end = e => { if (this._lookId === e.pointerId) this._lookId = null }
      look.addEventListener('pointerup', end)
      look.addEventListener('pointercancel', end)
      look.addEventListener('lostpointercapture', end)
    }

    // Action buttons
    for (const btn of document.querySelectorAll('[data-action]')) {
      this._actionButtons.push(btn)
      const action = btn.dataset.action
      btn.addEventListener('pointerdown', e => {
        if (!this.enabled) return
        e.preventDefault()
        e.stopPropagation()
        btn.setPointerCapture?.(e.pointerId)
        this._press(action, true, btn)
      })
      const release = e => {
        e.preventDefault()
        this._press(action, false, btn)
      }
      btn.addEventListener('pointerup', release)
      btn.addEventListener('pointercancel', release)
      btn.addEventListener('lostpointercapture', () => this._press(action, false, btn))
      // keep keyboard activation working for accessibility
      btn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this._press(action, true, btn) } })
      btn.addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this._press(action, false, btn) } })
    }
  }

  _press(action, down, btn) {
    if (!this.enabled && down) return
    switch (action) {
      case 'fire': this.fireHeld = down; break
      case 'aim': this.aimHeld = down; break
      case 'jump': if (down) this.jumpQueued = true; break
      case 'reload': if (down) this.reloadQueued = true; break
      case 'interact': if (down) this.interactQueued = true; break
      case 'switch': if (down) this.switchQueued = true; break
      case 'crouch':
        if (down) this.crouch = !this.crouch
        btn?.classList.toggle('active', this.crouch)
        break
      case 'sprint':
        if (down) this.sprint = !this.sprint
        btn?.classList.toggle('active', this.sprint)
        break
      default: break
    }
    if (down && btn) {
      btn.classList.add('active')
      setTimeout(() => { if (!['fire', 'aim', 'sprint', 'crouch'].includes(action)) btn.classList.remove('active') }, 120)
    }
  }

  get movement() {
    let x = 0, z = 0
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1
    if (this.keys.has('w') || this.keys.has('arrowup')) z -= 1
    if (this.keys.has('s') || this.keys.has('arrowdown')) z += 1
    x += this.moveX
    z += this.moveZ
    const len = Math.hypot(x, z)
    if (len > 1) { x /= len; z /= len }
    return { x, z }
  }

  consumeLook() {
    const out = { x: this.lookDX, y: this.lookDY }
    this.lookDX = 0
    this.lookDY = 0
    return out
  }

  consume(action) {
    if (!this[`${action}Queued`]) return false
    this[`${action}Queued`] = false
    return true
  }

  reset() {
    this.moveX = 0; this.moveZ = 0
    this.lookDX = 0; this.lookDY = 0
    this.fireHeld = false; this.aimHeld = false
    this.jumpQueued = false; this.reloadQueued = false
    this.interactQueued = false; this.switchQueued = false
    this.keys.clear()
    const knob = document.getElementById('joy-knob')
    if (knob) knob.style.transform = 'translate(0px, 0px)'
  }

  setEnabled(v) {
    this.enabled = v
    if (!v) this.reset()
    for (const btn of this._actionButtons) btn.classList.remove('active')
    if (document.pointerLockElement) document.exitPointerLock?.()
  }
}

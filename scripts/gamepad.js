/**
 * Jojo-OS Unified Input & DuckyPad Bridge
 * Supports:
 * 1. HTML5 Gamepad API (auto-detects DuckyPad ViGEm Virtual Xbox 360 / DS4 controllers)
 * 2. DuckyPad WebSocket + 6-digit PIN protocol (matching mrcuriousmind3-web/DuckyPad ControllerServer.cs)
 * 3. BroadcastChannel ('jojo_duckypad') for on-screen / pop-out virtual DuckyPad
 */
(function () {
  const listeners = new Set();
  const statusListeners = new Set();
  let ws = null;
  let wsConnected = false;
  let wsStatusText = 'Disconnected';
  let wsState = { buttons: {}, axes: [0, 0, 0, 0] };
  let virtualState = { buttons: {}, axes: [0, 0, 0, 0] };
  let prevButtons = {};

  const STANDARD_MAP = {
    0: 'A / Cross',
    1: 'B / Circle',
    2: 'X / Square',
    3: 'Y / Triangle',
    4: 'LB / L1',
    5: 'RB / R1',
    6: 'LT / L2',
    7: 'RT / R2',
    8: 'Back / Share',
    9: 'Start / Options',
    10: 'L3',
    11: 'R3',
    12: 'D-Pad Up',
    13: 'D-Pad Down',
    14: 'D-Pad Left',
    15: 'D-Pad Right'
  };

  // Map DuckyPad control names (ControllerServer.cs) -> Standard Gamepad indices
  const DUCKYPAD_NAME_MAP = {
    a: 0, south: 0, cross: 0,
    b: 1, east: 1, circle: 1,
    x: 2, west: 2, square: 2,
    y: 3, north: 3, triangle: 3,
    l1: 4, lb: 4,
    r1: 5, rb: 5,
    l2: 6, lt: 6,
    r2: 7, rt: 7,
    back: 8, select: 8, share: 8,
    start: 9, options: 9,
    l3: 10, r3: 11,
    up: 12, dpad_up: 12,
    down: 13, dpad_down: 13,
    left: 14, dpad_left: 14,
    right: 15, dpad_right: 15
  };

  const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('jojo_duckypad') : null;
  if (bc) {
    bc.onmessage = (ev) => {
      const msg = ev.data || {};
      if (typeof msg.button === 'number') {
        virtualState.buttons[msg.button] = Boolean(msg.pressed);
      }
      if (Array.isArray(msg.axes)) {
        virtualState.axes = msg.axes;
      }
    };
  }

  function getActiveGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) return pads[i];
    }
    return null;
  }

  function readState() {
    const gp = getActiveGamepad();
    const state = {
      connected: Boolean(gp || wsConnected),
      name: gp ? gp.id : wsConnected ? `DuckyPad (${wsStatusText})` : 'No Controller',
      wsConnected,
      wsStatusText,
      buttons: {},
      axes: [0, 0, 0, 0]
    };

    if (gp) {
      gp.buttons.forEach((b, idx) => {
        state.buttons[idx] = Boolean(b && (b.pressed || b.value > 0.5));
      });
      state.axes = [gp.axes[0] || 0, gp.axes[1] || 0, gp.axes[2] || 0, gp.axes[3] || 0];
    }

    if (wsConnected) {
      Object.entries(wsState.buttons).forEach(([k, v]) => {
        if (v) state.buttons[k] = true;
      });
      for (let i = 0; i < 4; i++) {
        if (Math.abs(wsState.axes[i] || 0) > 0.1) state.axes[i] = wsState.axes[i];
      }
    }

    Object.entries(virtualState.buttons).forEach(([k, v]) => {
      if (v) state.buttons[k] = true;
    });

    return state;
  }

  function connectDuckyPad(url, pin) {
    disconnectWebSocket();
    wsStatusText = 'Connecting...';
    emitStatus();

    try {
      ws = new WebSocket(url);
      ws.onopen = () => {
        wsStatusText = 'Pairing with PIN...';
        emitStatus();
        ws.send(
          JSON.stringify({
            type: 'pair',
            pin: String(pin || '').trim(),
            client: 'web',
            player: 1,
            deviceId: 'jojo-os-linux-web'
          })
        );
      };
      ws.onclose = (ev) => {
        wsConnected = false;
        wsStatusText = ev.reason || 'Disconnected';
        emitStatus();
      };
      ws.onerror = () => {
        wsConnected = false;
        wsStatusText = 'Connection blocked or refused (check port/HTTPS)';
        emitStatus();
      };
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === 'paired') {
            wsConnected = true;
            wsStatusText = `Paired (Player ${msg.player || 1})`;
            emitStatus();
          } else if (msg.type === 'error') {
            wsConnected = false;
            wsStatusText = msg.message || 'Pairing error';
            emitStatus();
          } else if (msg.type === 'button' && msg.control) {
            const idx = DUCKYPAD_NAME_MAP[String(msg.control).toLowerCase()];
            if (idx !== undefined) wsState.buttons[idx] = Boolean(msg.pressed ?? msg.down);
          } else if (msg.type === 'stick') {
            if (msg.stick === 'left') {
              wsState.axes[0] = Number(msg.x) || 0;
              wsState.axes[1] = Number(msg.y) || 0;
            } else if (msg.stick === 'right') {
              wsState.axes[2] = Number(msg.x) || 0;
              wsState.axes[3] = Number(msg.y) || 0;
            }
          } else if (msg.buttons) {
            wsState.buttons = msg.buttons;
          }
        } catch (_) {}
      };
    } catch (e) {
      wsStatusText = e.message;
      emitStatus();
    }
  }

  function disconnectWebSocket() {
    if (ws) {
      try { ws.close(); } catch (_) {}
      ws = null;
    }
    wsConnected = false;
    wsStatusText = 'Disconnected';
    wsState = { buttons: {}, axes: [0, 0, 0, 0] };
    emitStatus();
  }

  function setVirtualButton(idx, pressed) {
    virtualState.buttons[idx] = Boolean(pressed);
    if (bc) bc.postMessage({ button: idx, pressed: Boolean(pressed) });
  }

  function emitStatus() {
    const el = document.getElementById('tray-gamepad');
    const st = readState();
    if (el) {
      el.textContent = st.connected ? 'DuckyPad ON' : 'No Pad';
      el.style.color = st.connected ? 'var(--accent-2)' : 'var(--muted)';
      el.title = st.name;
    }
    statusListeners.forEach((cb) => cb(st));
  }

  function poll() {
    const st = readState();
    Object.keys(st.buttons).forEach((k) => {
      const pressed = Boolean(st.buttons[k]);
      if (pressed && !prevButtons[k]) {
        listeners.forEach((cb) => cb({ type: 'buttondown', button: Number(k), label: STANDARD_MAP[k] || `Btn ${k}` }));
      }
      prevButtons[k] = pressed;
    });
    requestAnimationFrame(poll);
  }

  window.addEventListener('gamepadconnected', emitStatus);
  window.addEventListener('gamepaddisconnected', emitStatus);
  requestAnimationFrame(poll);
  setInterval(emitStatus, 1500);

  window.JojoInput = {
    STANDARD_MAP,
    readState,
    connectWebSocket: connectDuckyPad,
    connectDuckyPad,
    disconnectWebSocket,
    setVirtualButton,
    onStatusChange(cb) {
      statusListeners.add(cb);
      return () => statusListeners.delete(cb);
    },
    onButtonDown(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    labelForButton(idx) {
      return STANDARD_MAP[idx] || `Pad ${idx}`;
    }
  };
})();

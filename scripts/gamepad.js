/**
 * Jojo-OS Unified Input & DuckyPad Bridge
 * Supports standard HTML5 Gamepad API (including DuckyPad ViGEm virtual Xbox/DS4 controllers)
 * and optional WebSocket bridge for direct LAN/phone input.
 */
(function () {
  const listeners = new Set();
  let ws = null;
  let wsConnected = false;
  let wsState = { buttons: {}, axes: [0, 0, 0, 0] };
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
      name: gp ? gp.id : wsConnected ? 'DuckyPad WebSocket Bridge' : 'No Controller',
      buttons: {},
      axes: [0, 0, 0, 0]
    };

    if (gp) {
      gp.buttons.forEach((b, idx) => {
        state.buttons[idx] = Boolean(b && (b.pressed || b.value > 0.5));
      });
      state.axes = [
        gp.axes[0] || 0,
        gp.axes[1] || 0,
        gp.axes[2] || 0,
        gp.axes[3] || 0
      ];
    }

    if (wsConnected) {
      Object.entries(wsState.buttons).forEach(([k, v]) => {
        if (v) state.buttons[k] = true;
      });
      for (let i = 0; i < 4; i++) {
        if (Math.abs(wsState.axes[i] || 0) > 0.1) state.axes[i] = wsState.axes[i];
      }
    }

    return state;
  }

  function connectWebSocket(url) {
    if (ws) {
      try { ws.close(); } catch (_) {}
      ws = null;
    }
    try {
      ws = new WebSocket(url);
      ws.onopen = () => {
        wsConnected = true;
        emitStatus();
      };
      ws.onclose = () => {
        wsConnected = false;
        emitStatus();
      };
      ws.onerror = () => {
        wsConnected = false;
        emitStatus();
      };
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.buttons) wsState.buttons = msg.buttons;
          if (msg.axes) wsState.axes = msg.axes;
          if (typeof msg.button === 'number') {
            wsState.buttons[msg.button] = Boolean(msg.pressed);
          }
        } catch (_) {}
      };
    } catch (_) {}
  }

  function disconnectWebSocket() {
    if (ws) {
      try { ws.close(); } catch (_) {}
      ws = null;
    }
    wsConnected = false;
    emitStatus();
  }

  function emitStatus() {
    const el = document.getElementById('tray-gamepad');
    if (!el) return;
    const st = readState();
    el.textContent = st.connected ? '🎮 DuckyPad' : '🎮 No Pad';
    el.style.color = st.connected ? 'var(--accent-2)' : 'var(--muted)';
    el.title = st.name;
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
    connectWebSocket,
    disconnectWebSocket,
    onButtonDown(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    labelForButton(idx) {
      return STANDARD_MAP[idx] || `Pad ${idx}`;
    }
  };
})();

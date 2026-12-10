/**
 * Jojo-OS Real x86 Linux VM (Powered by v86 WebAssembly x86 Emulator)
 * Boots an actual Linux kernel + BusyBox/Buildroot userspace in the browser.
 */
(function () {
  const DISTROS = {
    br56: {
      name: 'Linux 5.6 (Buildroot bzImage • 5.2 MB)',
      type: 'bzimage',
      url: 'https://cdn.jsdelivr.net/gh/alizafarbati/WebLinux@main/images/buildroot-bzimage.bin',
      cmdline: 'tsc=reliable mitigations=off random.trust_cpu=on',
      mem: 128
    },
    linux4: {
      name: 'Linux 4.x (Buildroot ISO • 7.7 MB)',
      type: 'cdrom',
      url: 'https://huggingface.co/datasets/AndyZijianZhang/webdsh-images/resolve/main/linux4.iso',
      mem: 128
    },
    linux26: {
      name: 'Linux 2.6 (Buildroot ISO • 5.7 MB)',
      type: 'cdrom',
      url: 'https://cdn.jsdelivr.net/gh/copy/images@master/linux.iso',
      mem: 64
    }
  };

  window.JojoOS.registerApp({
    id: 'linuxvm',
    title: 'Linux x86 VM',
    icon: '🐧',
    width: 780,
    height: 520,
    mount(container) {
      let emulator = null;
      let currentKey = 'br56';

      container.innerHTML = `
        <div style="display:flex;flex-direction:column;height:100%;background:#05070b;">
          <div class="toolbar" style="flex-wrap:wrap;gap:6px;">
            <select id="vm-distro" class="tool-btn" style="background:#111827;">
              ${Object.entries(DISTROS).map(([k, d]) => `<option value="${k}">${d.name}</option>`).join('')}
            </select>
            <button class="tool-btn" id="vm-boot" style="background:var(--accent);">Boot / Restart</button>
            <button class="tool-btn" id="vm-ctrlc">Ctrl+C</button>
            <button class="tool-btn" id="vm-send-uname">uname -a</button>
            <span id="vm-status" style="margin-left:auto;font-size:11px;color:var(--accent-2);">Initializing v86...</span>
          </div>
          <div id="vm-screen" tabindex="0" style="flex:1;overflow:auto;background:#000;padding:10px;outline:none;cursor:text;">
            <div style="white-space:pre;font-family:'Cascadia Code',Consolas,monospace;font-size:13px;line-height:1.25;color:#e2e8f0;"></div>
            <canvas style="display:none;max-width:100%;"></canvas>
          </div>
        </div>
      `;

      const screenEl = container.querySelector('#vm-screen');
      const statusEl = container.querySelector('#vm-status');
      const distroSel = container.querySelector('#vm-distro');

      function stopEmulator() {
        if (emulator) {
          try { emulator.stop(); } catch (_) {}
          emulator = null;
        }
      }

      function startVM(key) {
        stopEmulator();
        currentKey = key;
        const cfg = DISTROS[key];
        if (!window.V86 && !window.V86Starter) {
          statusEl.textContent = 'Error: libv86.js not loaded yet.';
          return;
        }
        const Ctor = window.V86 || window.V86Starter;
        statusEl.textContent = `Downloading & booting ${cfg.name}...`;

        const opts = {
          wasm_path: 'https://cdn.jsdelivr.net/npm/v86@latest/build/v86.wasm',
          memory_size: cfg.mem * 1024 * 1024,
          vga_memory_size: 4 * 1024 * 1024,
          screen_container: screenEl,
          bios: { url: 'https://cdn.jsdelivr.net/npm/v86@latest/bios/seabios.bin' },
          vga_bios: { url: 'https://cdn.jsdelivr.net/npm/v86@latest/bios/vgabios.bin' },
          autostart: true
        };

        if (cfg.type === 'bzimage') {
          opts.bzimage = { url: cfg.url };
          opts.cmdline = cfg.cmdline;
        } else {
          opts.cdrom = { url: cfg.url };
        }

        emulator = new Ctor(opts);
        emulator.add_listener('emulator-ready', () => {
          statusEl.textContent = `Running: ${cfg.name} (Click screen to type)`;
          screenEl.focus();
        });
      }

      container.querySelector('#vm-boot').onclick = () => startVM(distroSel.value);
      container.querySelector('#vm-ctrlc').onclick = () => {
        if (emulator && emulator.keyboard_send_scancodes) {
          // Ctrl down (0x1D), C down (0x2E), C up (0xAE), Ctrl up (0x9D)
          emulator.keyboard_send_scancodes([0x1d, 0x2e, 0xae, 0x9d]);
        }
        screenEl.focus();
      };
      container.querySelector('#vm-send-uname').onclick = () => {
        if (emulator && emulator.keyboard_send_text) {
          emulator.keyboard_send_text('uname -a\n');
        }
        screenEl.focus();
      };

      screenEl.onclick = () => screenEl.focus();

      // Cleanup if window is closed
      const obs = new MutationObserver(() => {
        if (!document.body.contains(screenEl)) {
          stopEmulator();
          obs.disconnect();
        }
      });
      obs.observe(document.body, { childList: true, subtree: true });

      startVM(currentKey);
    }
  });
})();

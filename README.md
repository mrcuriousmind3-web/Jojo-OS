# Jojo-OS ★

A browser-based desktop operating system built with pure **HTML, CSS, and JavaScript**, created and hosted 100% on GitHub.

## Features
- **Boot & Lock Screen** with live clock and user session
- **Window Manager** with draggable, resizable, minimizable, maximizable windows and z-index focus stacking
- **Virtual File System (`localStorage`)** persisting files and folders across browser reloads
- **Built-in Apps**:
  - **StandShell (Terminal)**: `ls`, `cd`, `cat`, `echo > file`, `touch`, `mkdir`, `rm`, `neofetch`, `theme`, `open`, `ora`, `nigerundayo`
  - **Files**: Browse, create, delete, and open files
  - **StandPad**: Edit and save files directly to the Virtual File System
  - **Calculator**: Standard expression calculator
  - **Canvas Studio**: Paint & export drawings as PNG
  - **Settings**: Switch between *Star Platinum*, *Golden Wind*, *Stone Ocean*, and *Classic Dark* themes, or toggle Retro CRT Scanlines

## Running on GitHub Pages
1. Open **Settings → Pages** in this repository.
2. Under **Build and deployment → Source**, select **GitHub Actions** (the workflow is already included at `.github/workflows/pages.yml`).
3. Visit `https://mrcuriousmind3-web.github.io/Jojo-OS/` once the workflow completes!

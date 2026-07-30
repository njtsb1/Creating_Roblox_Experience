# Creating an experience on Roblox

## Truck Racing Game

Project developed during the "Game Developer Training: Roblox & Metaverse" bootcamp, under the guidance of expert [Leonardo Vasques](https://www.linkedin.com/in/leonardovasques/ "Leonardo Vasques").
The project uses a **texture atlas** containing 32 trucks (`trucks_atlas.png`) and metadata (`trucks_atlas.json`, `manifest.json`). It includes a **Node packer script** (`pack_atlas.js`) to automatically generate 1× and @2x atlases.

## Technologies Used

- **Front-end HTML5/Canvas** (`index.html`, `style.css`, `script.js`) – runs in the browser.
  - **HTML** – interface and canvas
  - **CSS** – styling
  - **JavaScript** – game logic (loads JSON atlas)
- **Love2D (Lua)** – native execution via Love2D. - `main.lua`, `conf.lua`, `game.lua`, `atlas.lua`, `json.lua`
- **Assets and metadata**
  - `trucks_atlas.png` - 1× atlas (2048×2048)
  - `trucks_atlas@2x.png` - 2× atlas (4096×4096) (optional)
  - `trucks_atlas.json`, `trucks_atlas@2x.json`
  - `manifest.json` - normalized pivots and hitboxes
- **Tools**
  - `pack_atlas.js` - Node script to generate atlas and JSON files

## Atlas (layout and conventions)

- **1× Atlas**: `2048 × 2048` (4 columns × 8 rows)  
- **Slot per truck**: `512 × 256`  
- **Frames**: `truck_01` … `truck_32` in the JSON  
- **Default pivot**: `{ "x": 0.5, "y": 0.75 }` (normalized)  
- **Manifest**: normalized `pivot` and `hitbox` (x, y, w, h in the 0–1 range)

## How to generate the atlas (Node)

Prerequisites:

- Node.js (v14+)
- Dependencies: `sharp`, `glob`

## Installation

```bash
npm init -y
npm install sharp glob

```

## Running the Web prototype (HTML/CSS/JS)

Requirements

- Modern browser (Chrome, Firefox, Edge, Safari)

Steps

- Open `index.html` in your browser (double-click or via a local server).

Controls:

- Select number of trucks (4, 8, 16, 24, 32)
- Select your truck from the menu
- Start Race to begin; Reset to restart
- Click on a track to spectate that truck
- Spacebar for boost (selected truck)

## Running the native prototype (Love2D)

Requirements

- Love2D 11.x installed

To run

```bash
love .

```

Controls

- Spacebar - boost (selected truck)
- S - start race
- R - reset race
- Up / Down - increase/decrease number of active trucks
- Click on a track to select/spectate

## Best practices and tips

- Use PNGs with alpha transparency; remove dark backgrounds before packaging.
- Standardize filenames: `truck_01.png` … `truck_32.png`.
- Adjust the `pivot` in `manifest.json` to correct visual alignment for each truck.
- For final compression, generate `trucks_atlas.webp` with a PNG fallback.

![Screenshot](./docs/src/game.png)

[LICENSE](./LICENSE)

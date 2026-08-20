const fs = require('fs');
const path = require('path');
const glob = require('glob');
const sharp = require('sharp');

const INPUT_DIR = path.resolve(__dirname, 'input');
const OUT_DIR = path.resolve(__dirname, 'dist');
if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

const ATLAS_W = 2048;
const ATLAS_H = 2048;
const SLOT_W = 512;
const SLOT_H = 256;
const COLS = 4;
const ROWS = 8;
const TOTAL = COLS * ROWS;

async function prepareSlotImage(srcPath) {
  // Resize to fit 512x256 preserving aspect ratio, then extend to exact size with transparent background
  return sharp(srcPath)
    .resize({ width: SLOT_W, height: SLOT_H, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
}

async function buildAtlas() {
  // collect files truck_01.png ... truck_32.png (if missing, create transparent placeholder)
  const files = [];
  for (let i = 1; i <= TOTAL; i++) {
    const name = 'truck_' + String(i).padStart(2, '0') + path.extname('.png');
    const p = path.join(INPUT_DIR, name);
    files.push({ name: 'truck_' + String(i).padStart(2, '0'), path: p, exists: fs.existsSync(p) });
  }

  // prepare empty base
  let base = sharp({
    create: {
      width: ATLAS_W,
      height: ATLAS_H,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    }
  }).png();

  // composite list
  const composites = [];
  const frames = {};

  for (let idx = 0; idx < TOTAL; idx++) {
    const slotX = (idx % COLS) * SLOT_W;
    const slotY = Math.floor(idx / COLS) * SLOT_H;
    const entry = files[idx];

    let buffer;
    if (entry.exists) {
      buffer = await prepareSlotImage(entry.path);
    } else {
      // transparent placeholder
      buffer = await sharp({
        create: {
          width: SLOT_W,
          height: SLOT_H,
          channels: 4,
          background: { r: 0, g: 0, b: 0, alpha: 0 }
        }
      }).png().toBuffer();
    }

    composites.push({ input: buffer, left: slotX, top: slotY });

    frames[entry.name] = {
      frame: { x: slotX, y: slotY, w: SLOT_W, h: SLOT_H },
      pivot: { x: 0.5, y: 0.75 }
    };
  }

  // composite all
  const atlasBuffer = await base.composite(composites).png().toBuffer();
  const atlasPath = path.join(OUT_DIR, 'trucks_atlas.png');
  fs.writeFileSync(atlasPath, atlasBuffer);
  console.log('Wrote', atlasPath);

  // write trucks_atlas.json
  const atlasJson = {
    meta: { image: 'trucks_atlas.png', size: { w: ATLAS_W, h: ATLAS_H }, scale: '1' },
    frames: frames
  };
  fs.writeFileSync(path.join(OUT_DIR, 'trucks_atlas.json'), JSON.stringify(atlasJson, null, 2));
  console.log('Wrote trucks_atlas.json');

  // generate manifest.json (same structure as provided earlier)
  const manifest = {
    meta: {
      author: 'you',
      description: 'Manifest for 32 trucks: pivot (normalized) and hitbox (normalized x,y,w,h relative to frame)',
      atlas: 'trucks_atlas.png',
      atlasSize: { w: ATLAS_W, h: ATLAS_H },
      frameSize: { w: SLOT_W, h: SLOT_H },
      pivotConvention: 'normalized (0..1), pivot.x = 0 is left, pivot.y = 0 is top',
      hitboxConvention: 'normalized (0..1) relative to frame: x,y = top-left; w,h = width,height'
    },
    trucks: {}
  };

  for (let i = 1; i <= TOTAL; i++) {
    const id = 'truck_' + String(i).padStart(2, '0');
    manifest.trucks[id] = {
      displayName: `Truck ${String(i).padStart(2, '0')}`,
      pivot: { x: 0.5, y: 0.75 },
      hitbox: { x: 0.10, y: 0.55, w: 0.80, h: 0.30 }
    };
  }

  fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log('Wrote manifest.json');

  console.log('Done. Outputs in', OUT_DIR);
}

buildAtlas().catch(err => {
  console.error('Error building atlas:', err);
  process.exit(1);
});
//Fix: adjust assets path in .gitignore and clear cache

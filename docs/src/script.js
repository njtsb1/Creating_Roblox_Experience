const CANVAS = document.getElementById('race-canvas');
const ctx = CANVAS.getContext('2d', { alpha: false });

const playersSelect = document.getElementById('players');
const playerTruckSelect = document.getElementById('player-select');
const startBtn = document.getElementById('start-btn');
const resetBtn = document.getElementById('reset-btn');
const raceTimeEl = document.getElementById('race-time');
const leaderEl = document.getElementById('leader');

let atlasImg = null;
let atlasJson = null;

const MAX_TRUCKS = 32;
const FRAME_W = 512; // assumed frame width in atlas
const FRAME_H = 256; // assumed frame height in atlas

// Game state
let state = {
  count: 8,
  trucks: [],
  running: false,
  time: 0,
  playerIndex: 0,
  finishX: 0
};

// Load atlas JSON and image
async function loadAtlas(imgPath = './src/trucks_atlas.png', jsonPath = './src/trucks_atlas.json'){
  const [img, json] = await Promise.all([
    loadImage(imgPath),
    fetch(jsonPath).then(r => r.json())
  ]);
  atlasImg = img;
  atlasJson = json;
}

// helper to load image
function loadImage(src){
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error('Failed to load ' + src));
    i.src = src;
  });
}

// Truck class
class Truck {
  constructor(id, lane, frameId){
    this.id = id;
    this.lane = lane;
    this.frameId = frameId;
    this.x = 0; // progress along track (0..1)
    this.speed = 0.12 + Math.random() * 0.08; // base speed (units/sec)
    this.boost = 0;
    this.finished = false;
    this.time = 0;
  }
  update(dt){
    if(this.finished) return;
    // natural progress
    this.x += (this.speed + this.boost) * dt;
    // decay boost
    this.boost = Math.max(0, this.boost - dt * 1.5);
    if(this.x >= 1){
      this.x = 1;
      this.finished = true;
    }
    if(this.finished && this.time === 0) this.time = state.time;
  }
  applyBoost(){
    this.boost = Math.max(this.boost, 0.6); // short burst
  }
}

// Initialize UI options
function populateTruckOptions(){
  playerTruckSelect.innerHTML = '';
  for(let i=1;i<=MAX_TRUCKS;i++){
    const opt = document.createElement('option');
    opt.value = i-1;
    opt.textContent = `Truck ${String(i).padStart(2,'0')}`;
    playerTruckSelect.appendChild(opt);
  }
}
populateTruckOptions();

// Start/reset handlers
playersSelect.addEventListener('change', () => {
  state.count = Number(playersSelect.value);
  resetRace();
});
playerTruckSelect.addEventListener('change', () => {
  state.playerIndex = Number(playerTruckSelect.value);
});

startBtn.addEventListener('click', () => {
  if(!atlasImg || !atlasJson){
    alert('Atlas not loaded. Make sure trucks_atlas.png and trucks_atlas.json are present.');
    return;
  }
  if(!state.running){
    startRace();
  }
});
resetBtn.addEventListener('click', resetRace);

// Canvas click to spectate lane
CANVAS.addEventListener('click', (e) => {
  const rect = CANVAS.getBoundingClientRect();
  const cx = (e.clientX - rect.left) * (CANVAS.width / rect.width);
  const cy = (e.clientY - rect.top) * (CANVAS.height / rect.height);
  const laneH = CANVAS.height / state.count;
  const lane = Math.floor(cy / laneH);
  if(lane >= 0 && lane < state.count){
    state.playerIndex = lane;
    playerTruckSelect.value = lane;
  }
});

// Keyboard boost
window.addEventListener('keydown', (e) => {
  if(e.code === 'Space'){
    e.preventDefault();
    const t = state.trucks[state.playerIndex];
    if(t && !t.finished) t.applyBoost();
  }
});

// Setup and reset
function resetRace(){
  state.running = false;
  state.time = 0;
  state.trucks = [];
  const count = state.count;
  for(let i=0;i<count;i++){
    const id = i+1;
    const frameId = 'truck_' + String(id).padStart(2,'0');
    state.trucks.push(new Truck(id, i, frameId));
  }
  // finish line at 90% of canvas width
  state.finishX = 0.9 * CANVAS.width;
  updateUI();
  draw(); // initial draw
}

// Start
function startRace(){
  state.running = true;
  state.time = 0;
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

// Draw helpers
function draw(){
  // clear
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--track') || '#2b2b2b';
  ctx.fillRect(0,0,CANVAS.width,CANVAS.height);

  const lanes = state.count;
  const laneH = CANVAS.height / lanes;
  // draw lanes
  for(let i=0;i<lanes;i++){
    const y = i * laneH;
    ctx.fillStyle = i % 2 === 0 ? '#222' : '#1b1b1b';
    ctx.fillRect(0, y, CANVAS.width, laneH - 2);

    // lane divider
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y + laneH - 1);
    ctx.lineTo(CANVAS.width, y + laneH - 1);
    ctx.stroke();
  }

  // finish line
  ctx.fillStyle = '#fff';
  const fx = state.finishX;
  ctx.fillRect(fx, 0, 6, CANVAS.height);

  // draw trucks
  state.trucks.forEach((t, idx) => {
    const laneY = idx * laneH;
    const centerY = laneY + laneH * 0.5;
    const drawX = 40 + t.x * (state.finishX - 80); // padding
    drawFrame(t.frameId, drawX, centerY, 0.5);
    // name and progress
    ctx.fillStyle = idx === state.playerIndex ? '#f59e0b' : '#cbd5e1';
    ctx.font = '14px Inter, sans-serif';
    ctx.fillText(`#${String(t.id).padStart(2,'0')}`, 8, centerY + 6);
  });
}

// draw a frame from atlas centered at (cx, cy)
function drawFrame(id, cx, cy, scale = 1){
  if(!atlasJson || !atlasImg) return;
  const meta = atlasJson.frames[id];
  if(!meta) return;
  const f = meta.frame;
  const w = f.w * scale;
  const h = f.h * scale;
  const pivot = meta.pivot || { x: 0.5, y: 0.75 };
  const px = cx - pivot.x * w;
  const py = cy - pivot.y * h;
  ctx.drawImage(atlasImg, f.x, f.y, f.w, f.h, px, py, w, h);
}

// Game loop
let lastTime = performance.now();
function loop(now){
  const dt = (now - lastTime) / 1000;
  lastTime = now;
  if(state.running){
    state.time += dt;
    // update trucks
    state.trucks.forEach(t => {
      // small random variation
      if(Math.random() < 0.02 * dt) t.speed += (Math.random() - 0.5) * 0.02;
      t.update(dt);
    });

    // determine leader
    const leader = state.trucks.reduce((a,b) => (b.x > a.x ? b : a), state.trucks[0]);
    leaderEl.textContent = `#${String(leader.id).padStart(2,'0')}`;

    // stop if all finished
    if(state.trucks.every(t => t.finished)){
      state.running = false;
    }
  }

  updateUI();
  draw();

  if(state.running) requestAnimationFrame(loop);
}

// UI updates
function updateUI(){
  raceTimeEl.textContent = state.time.toFixed(2) + 's';
}

// Resize canvas responsively
function resizeCanvas(){
  const wrapW = Math.min(window.innerWidth - 40, 1200);
  const aspect = 16/9;
  CANVAS.width = Math.floor(wrapW);
  CANVAS.height = Math.floor(wrapW / aspect);
  // recompute finishX
  state.finishX = 0.9 * CANVAS.width;
  draw();
}
window.addEventListener('resize', resizeCanvas);

// Preload and init
(async function init(){
  try{
    await loadAtlas();
  }catch(err){
    console.error('Atlas load failed:', err);
    alert('Failed to load atlas or JSON. Make sure trucks_atlas.png and trucks_atlas.json are in the same folder.');
    return;
  }

  // populate player select with available trucks (limit to 32)
  for(let i=1;i<=MAX_TRUCKS;i++){
    const opt = document.createElement('option');
    opt.value = i-1;
    opt.textContent = `Truck ${String(i).padStart(2,'0')}`;
    playerTruckSelect.appendChild(opt);
  }

  // default selections
  state.count = Number(playersSelect.value);
  state.playerIndex = Number(playerTruckSelect.value) || 0;

  resizeCanvas();
  resetRace();
})();

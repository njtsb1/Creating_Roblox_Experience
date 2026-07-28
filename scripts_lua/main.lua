local Game = require("game")

local game
local canvasW, canvasH

function love.load()
  math.randomseed(os.time())
  -- paths (expect files in project root or in same folder as .love)
  local atlasImg = "trucks_atlas.png"
  local atlasJson = "trucks_atlas.json"
  local manifest = "manifest.json"

  -- create game
  game = Game:new(atlasImg, atlasJson, manifest)

  -- initial canvas size
  canvasW, canvasH = love.graphics.getDimensions()
  game.finishX = 0.9 * canvasW

  love.graphics.setBackgroundColor(0.04, 0.06, 0.08)
end

function love.resize(w, h)
  canvasW, canvasH = w, h
  if game then game.finishX = 0.9 * canvasW end
end

function love.update(dt)
  if game then game:update(dt) end
end

function love.draw()
  if not game then return end
  game:draw(canvasW, canvasH)

  -- HUD
  love.graphics.setColor(1,1,1)
  love.graphics.setFont(love.graphics.newFont(12))
  love.graphics.print(("Time: %.2fs"):format(game.time), 10, 10)
  local leader = 1
  for i = 1, game.count do
    if game.trucks[i].x > game.trucks[leader].x then leader = i end
  end
  love.graphics.print(("Leader: #%02d"):format(game.trucks[leader].id), 10, 26)
  love.graphics.print(("Player: #%02d (Space to boost)"):format(game.trucks[game.playerIndex].id), 10, 42)
end

function love.keypressed(key)
  if key == "space" then
    game:applyBoostToPlayer()
  elseif key == "s" then
    game:start()
  elseif key == "r" then
    game:reset(game.count)
  elseif key == "up" then
    game.count = math.min(32, game.count + 1)
    game:reset(game.count)
  elseif key == "down" then
    game.count = math.max(1, game.count - 1)
    game:reset(game.count)
  end
end

function love.mousepressed(x, y, button)
  if button == 1 then
    game:clickAt(x, y, canvasW, canvasH)
  end
end

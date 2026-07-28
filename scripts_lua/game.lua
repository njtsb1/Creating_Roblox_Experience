local Game = {}
Game.__index = Game

local Atlas = require("atlas")

function Game:new(atlasPath, atlasJson, manifestPath)
  local self = setmetatable({}, Game)
  self.atlas = Atlas.load(atlasPath, atlasJson)
  self.manifest = nil
  if love.filesystem.getInfo(manifestPath) then
    local raw = love.filesystem.read(manifestPath)
    local json = require("json")
    self.manifest = json.decode(raw)
  end

  self.count = 8
  self.trucks = {}
  self.running = false
  self.time = 0
  self.playerIndex = 1
  self.finishX = 0
  self:initTrucks()
  return self
end

function Game:initTrucks()
  self.trucks = {}
  for i = 1, 32 do
    local t = {
      id = i,
      frameId = ("truck_%02d"):format(i),
      x = 0,
      speed = 0.12 + math.random() * 0.08,
      boost = 0,
      finished = false,
      finishTime = nil
    }
    table.insert(self.trucks, t)
  end
end

function Game:reset(count)
  self.count = count or self.count
  self.running = false
  self.time = 0
  for i, t in ipairs(self.trucks) do
    t.x = 0
    t.speed = 0.12 + math.random() * 0.08
    t.boost = 0
    t.finished = false
    t.finishTime = nil
  end
end

function Game:start()
  self.running = true
  self.time = 0
end

function Game:update(dt)
  if not self.running then return end
  self.time = self.time + dt
  for i = 1, self.count do
    local t = self.trucks[i]
    if not t.finished then
      t.x = t.x + (t.speed + t.boost) * dt
      t.boost = math.max(0, t.boost - dt * 1.5)
      if t.x >= 1 then
        t.x = 1
        t.finished = true
        t.finishTime = self.time
      end
    end
  end
  -- stop if all finished
  local all = true
  for i = 1, self.count do
    if not self.trucks[i].finished then all = false; break end
  end
  if all then self.running = false end
end

function Game:applyBoostToPlayer()
  local t = self.trucks[self.playerIndex]
  if t and not t.finished then t.boost = math.max(t.boost, 0.6) end
end

function Game:clickAt(x, y, canvasW, canvasH)
  local laneH = canvasH / self.count
  local lane = math.floor(y / laneH) + 1
  if lane >= 1 and lane <= self.count then
    self.playerIndex = lane
  end
end

function Game:draw(canvasW, canvasH)
  -- draw track lanes
  local laneH = canvasH / self.count
  for i = 1, self.count do
    local y = (i-1) * laneH
    love.graphics.setColor(0.12, 0.12, 0.12)
    love.graphics.rectangle("fill", 0, y, canvasW, laneH - 2)
    love.graphics.setColor(1,1,1,0.04)
    love.graphics.setLineWidth(1)
    love.graphics.line(0, y + laneH - 1, canvasW, y + laneH - 1)
  end

  -- finish line
  local fx = self.finishX
  love.graphics.setColor(1,1,1)
  love.graphics.rectangle("fill", fx, 0, 6, canvasH)

  -- draw trucks
  for i = 1, self.count do
    local t = self.trucks[i]
    local laneY = (i-1) * laneH
    local centerY = laneY + laneH * 0.5
    local drawX = 40 + t.x * (fx - 80)
    self.atlas:drawFrame(t.frameId, drawX, centerY, 0.5)
    -- label
    if i == self.playerIndex then love.graphics.setColor(1, 0.62, 0.06) else love.graphics.setColor(0.8,0.85,0.9) end
    love.graphics.setFont(love.graphics.newFont(14))
    love.graphics.print(("#%02d"):format(t.id), 8, centerY + 6)
  end
  love.graphics.setColor(1,1,1)
end

return Game

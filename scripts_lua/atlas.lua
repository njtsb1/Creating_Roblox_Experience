local json = require("json")

local atlas = {}
atlas.__index = atlas

function atlas.load(atlasImagePath, atlasJsonPath)
  local self = setmetatable({}, atlas)
  -- load image
  if not love.filesystem.getInfo(atlasImagePath) then
    error("Atlas image not found: " .. atlasImagePath)
  end
  self.image = love.graphics.newImage(atlasImagePath)

  -- load json
  if not love.filesystem.getInfo(atlasJsonPath) then
    error("Atlas JSON not found: " .. atlasJsonPath)
  end
  local raw = love.filesystem.read(atlasJsonPath)
  local parsed = json.decode(raw)
  self.meta = parsed.meta
  self.frames = parsed.frames or {}
  return self
end

function atlas:getFrame(id)
  return self.frames[id]
end

function atlas:drawFrame(id, cx, cy, scale)
  local f = self.frames[id]
  if not f then return end
  local fr = f.frame
  local pivot = f.pivot or { x = 0.5, y = 0.75 }
  local w = fr.w * (scale or 1)
  local h = fr.h * (scale or 1)
  local px = cx - pivot.x * w
  local py = cy - pivot.y * h
  love.graphics.draw(self.image, love.graphics.newQuad(fr.x, fr.y, fr.w, fr.h, self.image:getDimensions()), px, py, 0, (scale or 1), (scale or 1))
end

return atlas

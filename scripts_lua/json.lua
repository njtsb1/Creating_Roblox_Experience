local json = {}

local function decode_error(str, idx, msg)
  error(("JSON decode error at %d: %s"):format(idx, msg))
end

local function skip_whitespace(str, idx)
  local _, e = str:find("^[ \n\r\t]*", idx)
  return (e or idx)
end

local function parse_string(str, idx)
  idx = idx + 1
  local res = {}
  while true do
    local c = str:sub(idx, idx)
    if c == '"' then
      return table.concat(res), idx + 1
    elseif c == "\\" then
      local esc = str:sub(idx+1, idx+1)
      local map = { ['"']='"', ['\\']='\\', ['/']='/', ['b']='\b', ['f']='\f', ['n']='\n', ['r']='\r', ['t']='\t' }
      if map[esc] then
        table.insert(res, map[esc])
        idx = idx + 2
      elseif esc == 'u' then
        local hex = str:sub(idx+2, idx+5)
        local code = tonumber(hex, 16)
        if not code then decode_error(str, idx, "invalid unicode escape") end
        table.insert(res, utf8.char(code))
        idx = idx + 6
      else
        decode_error(str, idx, "invalid escape char")
      end
    else
      if c == "" then decode_error(str, idx, "unterminated string") end
      table.insert(res, c)
      idx = idx + 1
    end
  end
end

local function parse_number(str, idx)
  local s, e = str:find('^-?%d+%.?%d*[eE]?[+-]?%d*', idx)
  if not s then decode_error(str, idx, "invalid number") end
  local num = tonumber(str:sub(s, e))
  return num, e + 1
end

local function parse_value(str, idx)
  idx = skip_whitespace(str, idx)
  local c = str:sub(idx, idx)
  if c == '"' then
    return parse_string(str, idx)
  elseif c == '{' then
    return parse_object(str, idx)
  elseif c == '[' then
    return parse_array(str, idx)
  elseif c == 't' and str:sub(idx, idx+3) == 'true' then
    return true, idx + 4
  elseif c == 'f' and str:sub(idx, idx+4) == 'false' then
    return false, idx + 5
  elseif c == 'n' and str:sub(idx, idx+3) == 'null' then
    return nil, idx + 4
  else
    return parse_number(str, idx)
  end
end

function parse_array(str, idx)
  local res = {}
  idx = idx + 1
  idx = skip_whitespace(str, idx)
  if str:sub(idx, idx) == ']' then return res, idx + 1 end
  while true do
    local val
    val, idx = parse_value(str, idx)
    table.insert(res, val)
    idx = skip_whitespace(str, idx)
    local c = str:sub(idx, idx)
    if c == ']' then return res, idx + 1 end
    if c ~= ',' then decode_error(str, idx, "expected comma in array") end
    idx = idx + 1
  end
end

function parse_object(str, idx)
  local res = {}
  idx = idx + 1
  idx = skip_whitespace(str, idx)
  if str:sub(idx, idx) == '}' then return res, idx + 1 end
  while true do
    local key
    if str:sub(idx, idx) ~= '"' then decode_error(str, idx, "expected string key") end
    key, idx = parse_string(str, idx)
    idx = skip_whitespace(str, idx)
    if str:sub(idx, idx) ~= ':' then decode_error(str, idx, "expected colon") end
    idx = idx + 1
    local val
    val, idx = parse_value(str, idx)
    res[key] = val
    idx = skip_whitespace(str, idx)
    local c = str:sub(idx, idx)
    if c == '}' then return res, idx + 1 end
    if c ~= ',' then decode_error(str, idx, "expected comma in object") end
    idx = idx + 1
  end
end

function json.decode(str)
  if type(str) ~= "string" then error("json.decode expects a string") end
  local res, idx = parse_value(str, 1)
  idx = skip_whitespace(str, idx)
  if idx <= #str then decode_error(str, idx, "trailing characters") end
  return res
end

return json

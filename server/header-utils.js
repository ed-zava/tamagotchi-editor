// header-utils.js
const fs = require('fs');
const path = require('path');

function bytesTo12BitCommands(bytes) {
  const commands = [];
  for (let i = 0; i + 2 < bytes.length; i += 3) {
    const b1 = bytes[i];
    const b2 = bytes[i + 1];
    const b3 = bytes[i + 2];
    const cmd1 = (b1 << 4) | (b2 >> 4);
    const cmd2 = ((b2 & 0x0F) << 8) | b3;
    commands.push(cmd1, cmd2);
  }
  return commands;
}

function commandsToBytes(commands) {
  const bytes = [];
  for (let i = 0; i < commands.length; i += 2) {
    const cmd1 = commands[i];
    const cmd2 = commands[i + 1] ?? 0;
    const b1 = (cmd1 >> 4) & 0xFF;
    const b2 = ((cmd1 & 0xF) << 4) | ((cmd2 >> 8) & 0xF);
    const b3 = cmd2 & 0xFF;
    bytes.push(b1, b2, b3);
  }
  return bytes;
}

function readHeaderBytes(headerPath) {
  const headerContent = fs.readFileSync(headerPath, 'utf8');
  const match = headerContent.match(/\{([^}]+)\}/);
  if (!match) throw new Error('No byte array found in header file.');
  return match[1]
    .split(',')
    .map(b => b.trim())
    .filter(Boolean)
    .map(hex => parseInt(hex, 16));
}

function loadCommandsFromJson(jsonPath) {
  if (!fs.existsSync(jsonPath)) {
    throw new Error(`Missing ${jsonPath}. Generate it first.`);
  }
  const json = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  if (!json || !Array.isArray(json.commands)) {
    throw new Error(`${jsonPath} does not contain a "commands" array.`);
  }
  return json.commands;
}

function formatHeader(bytes) {
  const byteLines = bytes.map(b => `0x${b.toString(16).padStart(2, '0')}`);
  return `static const unsigned char g_program_b12[] PROGMEM = {\n  ${byteLines.join(', ')}\n};\n`;
}

function ensureDirFor(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

module.exports = {
  bytesTo12BitCommands,
  commandsToBytes,
  readHeaderBytes,
  loadCommandsFromJson,
  formatHeader,
  ensureDirFor,
};

// inject-sprites.js
const fs = require('fs');
const path = require('path');

const here = __dirname;
const dataPath = path.join(here, 'data.json');
let spritesPath = path.join(here, 'sprites.json'); 

// Optional fallback: if not found locally, try one level up or ./server
if (!fs.existsSync(spritesPath)) {
  const alt1 = path.join(here, '..', 'sprites.json');
  const alt2 = path.join(here, 'server', 'sprites.json');
  if (fs.existsSync(alt1)) spritesPath = alt1;
  else if (fs.existsSync(alt2)) spritesPath = alt2;
}

if (!fs.existsSync(dataPath)) {
  console.error(`Missing data.json at ${dataPath}`);
  process.exit(1);
}
if (!fs.existsSync(spritesPath)) {
  console.error(`Missing sprites.json at ${spritesPath}`);
  process.exit(1);
}

console.log(`Using data:    ${dataPath}`);
console.log(`Using sprites: ${spritesPath}`);

const original = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const spritesFile = JSON.parse(fs.readFileSync(spritesPath, 'utf8'));
const sprites = Array.isArray(spritesFile) ? spritesFile :
                Array.isArray(spritesFile.sprites) ? spritesFile.sprites : [];

const commands = [...original.commands];
let patched = 0;

sprites.forEach((sprite, idx) => {
  let { startIndex, instructions } = sprite || {};
  if (!Number.isInteger(startIndex) || !Array.isArray(instructions)) {
    console.warn(`Skip sprite ${idx}: invalid shape`); return;
  }
  instructions = instructions.map(v => typeof v === 'string' ? parseInt(v, 10) : v);
  if (startIndex < 0 || startIndex + instructions.length > commands.length) {
    console.warn(`Skip sprite ${idx}: out of range`); return;
  }
  for (let i = 0; i < instructions.length; i++) {
    commands[startIndex + i] = instructions[i];
  }
  patched++;
});

if (patched === 0) console.warn('Warning: 0 sprite blocks patched.');
fs.writeFileSync(dataPath, JSON.stringify({ commands }, null, 2));
console.log(`Patched ${patched} sprite block(s). Wrote ${dataPath}.`);

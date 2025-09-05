const fs = require('fs');


const spriteNames = require('./spriteNames.js');
const data = JSON.parse(fs.readFileSync('data.json', 'utf8'));
const commands = data.commands;

const sprites = [];
let i = 0;
let spriteIndex = 0;

while (i < commands.length - 16) {
  // Check for 15x 0x9NN + 1x 0x1NN
  const possibleSprite = commands.slice(i, i + 16);

  const isSpriteBlock =
    possibleSprite.length === 16 &&
    possibleSprite.slice(0, 15).every(c => (c & 0xF00) === 0x900) &&
    (possibleSprite[15] & 0xF00) === 0x100;

  if (isSpriteBlock) {
    const name= spriteNames[spriteIndex] || `sprite_${spriteIndex}`;
    sprites.push({
      name,
      startIndex: i,
      instructions: possibleSprite
    });
    spriteIndex += 1;
    i += 16; // Skip past this block
  } else {
    i++;
  }
}

fs.writeFileSync('sprites.json', JSON.stringify({ sprites }, null, 2));
console.log(`Found ${sprites.length} sprite blocks and saved to sprites.json`);

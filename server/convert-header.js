#!/usr/bin/env node
const fs = require('fs');
const {
  bytesTo12BitCommands,
  readHeaderBytes,
} = require('./header-utils');

const HEADER_FILE = 'rom_12bit.h';
const JSON_FILE = 'data.json';

try {
  const originalBytes = readHeaderBytes(HEADER_FILE);
  console.log(`Loaded ${originalBytes.length} bytes from ${HEADER_FILE}`);

  const commands = bytesTo12BitCommands(originalBytes);
  console.log(`Parsed ${commands.length} 12-bit commands`);

  fs.writeFileSync(JSON_FILE, JSON.stringify({ commands }, null, 2));
  console.log(`Commands saved to ${JSON_FILE}`);
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

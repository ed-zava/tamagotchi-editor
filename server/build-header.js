#!/usr/bin/env node
const fs = require('fs');
const {
  commandsToBytes,
  loadCommandsFromJson,
  formatHeader,
  ensureDirFor,
} = require('./header-utils');

const JSON_FILE = 'data.json';
const OUTPUT_TO_ARDUINO = 'arduino/rom_12bit.h';

try {
  const commands = loadCommandsFromJson(JSON_FILE);
  const bytes = commandsToBytes(commands);
  ensureDirFor(OUTPUT_TO_ARDUINO);
  fs.writeFileSync(OUTPUT_TO_ARDUINO, formatHeader(bytes));
  console.log(`Header written to ${OUTPUT_TO_ARDUINO}`);
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

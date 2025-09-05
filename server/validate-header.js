#!/usr/bin/env node
const fs = require('fs');
const {
  commandsToBytes,
  readHeaderBytes,
  loadCommandsFromJson,
  formatHeader,
} = require('./header-utils');

const HEADER_FILE = 'rom_12bit.h';
const JSON_FILE = 'data.json';
const OUTPUT_HEADER_FILE = 'rom_12bit_regenerated.h';
const deepScan = process.argv.includes('--deep-scan');

try {
  const originalBytes = readHeaderBytes(HEADER_FILE);
  console.log(`Loaded ${originalBytes.length} bytes from ${HEADER_FILE}`);

  const commands = loadCommandsFromJson(JSON_FILE);
  const regeneratedBytes = commandsToBytes(commands);

  fs.writeFileSync(OUTPUT_HEADER_FILE, formatHeader(regeneratedBytes));
  console.log(`Regenerated header written to ${OUTPUT_HEADER_FILE}`);

  // Length-only check (default)
  if (regeneratedBytes.length === originalBytes.length) {
    console.log('Length check PASSED — byte length matches original');
  } else {
    console.warn('Length check FAILED — mismatch detected');
    console.warn(`Original length:   ${originalBytes.length}`);
    console.warn(`Regenerated length:${regeneratedBytes.length}`);
  }

  // Optional deep comparison
  if (deepScan) {
    const same = Buffer.from(originalBytes).equals(Buffer.from(regeneratedBytes));
    if (same) {
      console.log('Deep scan PASSED — byte-for-byte match');
    } else {
      console.warn('Deep scan FAILED — byte-for-byte mismatch');
    }
  }
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

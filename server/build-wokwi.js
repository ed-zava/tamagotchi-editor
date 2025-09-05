#!/usr/bin/env node
// build-wokwi.js
// Usage:
//   node build-wokwi.js            # clean rebuild (recommended)
//   node build-wokwi.js --no-clean # incremental build
//   node build-wokwi.js --verbose  # extra logs
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const VERBOSE = process.argv.includes('--verbose');
const NO_CLEAN = process.argv.includes('--no-clean');

const FQBN = 'arduino:avr:uno';
const SKETCH_DIR = path.resolve(__dirname, 'arduino');
const SKETCH_INO = path.join(SKETCH_DIR, 'arduino.ino');
const BUILD_DIR = path.join(SKETCH_DIR, 'build');
const SKETCH_NAME = path.basename(SKETCH_INO, '.ino'); // "arduino"

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, {
      stdio: 'inherit',
      shell: process.platform === 'win32',
      ...opts,
    });
    p.on('error', reject);
    p.on('exit', code => (code === 0 ? resolve() : reject(new Error(`${cmd} exited with ${code}`))));
  });
}

async function outJson(cmd, args) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { shell: process.platform === 'win32' });
    let out = '', err = '';
    p.stdout.on('data', d => (out += d));
    p.stderr.on('data', d => (err += d));
    p.on('error', reject);
    p.on('exit', code => {
      if (code !== 0) return reject(new Error(err || `${cmd} exited with ${code}`));
      try { resolve(JSON.parse(out)); }
      catch (e) { reject(new Error(`Failed to parse JSON from ${cmd}: ${e.message}\n${out}`)); }
    });
  });
}

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function cleanDir(dir) {
  if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function findHexFiles(rootDir) {
  const results = [];
  (function walk(d) {
    if (!fs.existsSync(d)) return;
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.isFile() && p.endsWith('.hex')) results.push(p);
    }
  })(rootDir);
  return results;
}

async function ensurePrereqs() {
  try { await run('arduino-cli', ['version']); }
  catch {
    console.error('arduino-cli not found. Install: https://arduino.github.io/arduino-cli/latest/installation/');
    process.exit(1);
  }

  await run('arduino-cli', ['core', 'update-index']);
  try {
    const cores = await outJson('arduino-cli', ['core', 'list', '--format', 'json']);
    const haveAVR = Array.isArray(cores) && cores.some(c => c.ID === 'arduino:avr');
    if (!haveAVR) {
      console.log('Installing core arduino:avr...');
      await run('arduino-cli', ['core', 'install', 'arduino:avr']);
    } else if (VERBOSE) {
      console.log('Core arduino:avr already installed');
    }
  } catch {
    // If listing fails, do an idempotent install attempt
    await run('arduino-cli', ['core', 'install', 'arduino:avr']);
  }
}

async function compile() {
  if (!fs.existsSync(SKETCH_DIR) || !fs.existsSync(SKETCH_INO)) {
    console.error(`Sketch not found. Expected: ${SKETCH_INO}`);
    process.exit(1);
  }

  if (NO_CLEAN) {
    ensureDir(BUILD_DIR);
    if (VERBOSE) console.log(`NO CLEAN: using existing ${BUILD_DIR}`);
  } else {
    console.log(`Cleaning and regenerating ${BUILD_DIR} ...`);
    cleanDir(BUILD_DIR);
  }

  const args = [
    'compile',
    '--fqbn', FQBN,
    '--build-path', BUILD_DIR, // all intermediates + outputs here
    '--export-binaries',       // also drop .hex next to sketch
    SKETCH_DIR
  ];
  if (VERBOSE) args.push('--verbose');

  console.log(`Compiling ${SKETCH_INO} for ${FQBN}...`);
  await run('arduino-cli', args);

  // Preferred exported hex names
  const exported1 = path.join(SKETCH_DIR, `${SKETCH_NAME}.ino.hex`);
  const exported2 = path.join(SKETCH_DIR, `${SKETCH_NAME}.ino.with_bootloader.hex`);

  let shown = false;
  for (const candidate of [exported1, exported2]) {
    if (fs.existsSync(candidate)) {
      console.log(`HEX: ${candidate}`);
      shown = true;
    }
  }

  // Also report anything inside build/ for Wokwi
  const hexes = findHexFiles(BUILD_DIR);
  if (hexes.length) {
    console.log('Build artifacts in arduino/build (for Wokwi):');
    for (const h of hexes) console.log(`- ${h}`);
    shown = true;
  }

  if (!shown) {
    console.warn('Build completed, but no .hex found. Check compile output above or paths below:');
    console.warn(`- ${exported1}`);
    console.warn(`- ${exported2}`);
    console.warn(`- ${BUILD_DIR} (recursive)`);
  }
}

(async () => {
  try {
    await ensurePrereqs();
    await compile();
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
})();

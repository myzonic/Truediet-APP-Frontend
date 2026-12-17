/**
 * Font asset integrity check for the premium typography system.
 *
 * Verifies that every bundled file is a static TTF with the expected OS/2
 * weight and italic flag, and that each family's SIL Open Font License is
 * present. Official sources are recorded in docs/audit/typography.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const FONT_ROOT = path.join(ROOT, 'assets', 'fonts');
const LICENSE_ROOT = path.join(FONT_ROOT, 'licenses');

const families = {
  pliant: {
    license: 'Pliant-OFL.txt',
    files: [
      ['Pliant-normal-300.ttf', 300, false],
      ['Pliant-normal-400.ttf', 400, false],
      ['Pliant-normal-600.ttf', 600, false],
      ['Pliant-normal-700.ttf', 700, false],
      ['Pliant-normal-800.ttf', 800, false],
      ['Pliant-italic-300.ttf', 300, true],
      ['Pliant-italic-400.ttf', 400, true],
      ['Pliant-italic-600.ttf', 600, true],
      ['Pliant-italic-700.ttf', 700, true],
    ],
  },
  chivo: {
    license: 'Chivo-OFL.txt',
    files: [
      ['Chivo-normal-300.ttf', 300, false],
      ['Chivo-normal-400.ttf', 400, false],
      ['Chivo-normal-500.ttf', 500, false],
      ['Chivo-normal-600.ttf', 600, false],
      ['Chivo-normal-700.ttf', 700, false],
      ['Chivo-normal-800.ttf', 800, false],
      ['Chivo-italic-300.ttf', 300, true],
      ['Chivo-italic-400.ttf', 400, true],
      ['Chivo-italic-600.ttf', 600, true],
      ['Chivo-italic-700.ttf', 700, true],
    ],
  },
  sofiasans: {
    license: 'SofiaSans-OFL.txt',
    files: [
      ['SofiaSans-normal-300.ttf', 300, false],
      ['SofiaSans-normal-400.ttf', 400, false],
      ['SofiaSans-normal-500.ttf', 500, false],
      ['SofiaSans-normal-600.ttf', 600, false],
      ['SofiaSans-normal-700.ttf', 700, false],
      ['SofiaSans-normal-800.ttf', 800, false],
      ['SofiaSans-italic-300.ttf', 300, true],
      ['SofiaSans-italic-400.ttf', 400, true],
      ['SofiaSans-italic-500.ttf', 500, true],
      ['SofiaSans-italic-600.ttf', 600, true],
      ['SofiaSans-italic-700.ttf', 700, true],
    ],
  },
  encodesans: {
    license: 'EncodeSansSemiExpanded-OFL.txt',
    // Encode's Thin/ExtraLight masters report 250/275 in OS/2 while Google
    // Fonts correctly serves them as CSS weights 100/200.
    files: [
      ['EncodeSansSemiExpanded-normal-100.ttf', 250, false],
      ['EncodeSansSemiExpanded-normal-200.ttf', 275, false],
      ['EncodeSansSemiExpanded-normal-300.ttf', 300, false],
      ['EncodeSansSemiExpanded-normal-400.ttf', 400, false],
      ['EncodeSansSemiExpanded-normal-500.ttf', 500, false],
      ['EncodeSansSemiExpanded-normal-600.ttf', 600, false],
      ['EncodeSansSemiExpanded-normal-700.ttf', 700, false],
      ['EncodeSansSemiExpanded-normal-800.ttf', 800, false],
      ['EncodeSansSemiExpanded-normal-900.ttf', 900, false],
    ],
  },
};

function readTables(buffer) {
  assert.equal(buffer.subarray(0, 4).toString('hex'), '00010000', 'expected a TTF sfnt header');
  const count = buffer.readUInt16BE(4);
  const tables = new Map();
  for (let index = 0; index < count; index += 1) {
    const offset = 12 + index * 16;
    const tag = buffer.subarray(offset, offset + 4).toString('latin1');
    tables.set(tag, buffer.readUInt32BE(offset + 8));
  }
  return tables;
}

let checked = 0;
for (const [folder, definition] of Object.entries(families)) {
  const license = fs.readFileSync(path.join(LICENSE_ROOT, definition.license), 'utf8');
  assert.match(license, /SIL OPEN FONT LICENSE/i, `${definition.license} must be an OFL license`);
  for (const [name, expectedWeight, expectedItalic] of definition.files) {
    const filePath = path.join(FONT_ROOT, folder, name);
    assert.ok(fs.existsSync(filePath), `missing font asset ${filePath}`);
    const buffer = fs.readFileSync(filePath);
    const tables = readTables(buffer);
    assert.ok(tables.has('OS/2') && tables.has('head'), `${name} is missing OS/2 or head`);
    assert.ok(!tables.has('fvar'), `${name} must be a static instance, not a variable font`);
    const weight = buffer.readUInt16BE(tables.get('OS/2') + 4);
    assert.equal(weight, expectedWeight, `${name} has unexpected OS/2 weight`);
    const flags = buffer.readUInt16BE(tables.get('head') + 44);
    assert.equal(Boolean(flags & 2), expectedItalic, `${name} has unexpected italic flag`);
    checked += 1;
  }
}

const appFonts = fs.readFileSync(path.join(ROOT, 'src', 'theme', 'fontAssets.ts'), 'utf8');
for (const [folder, definition] of Object.entries(families)) {
  for (const [name] of definition.files) {
    assert.match(
      appFonts,
      new RegExp(`assets/fonts/${folder}/${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`),
      `${name} is not registered in APP_FONTS`
    );
  }
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const sourceFiles = walk(path.join(ROOT, 'src')).filter((file) => /\.tsx?$/.test(file));
for (const file of sourceFiles) {
  const source = fs.readFileSync(file, 'utf8');
  assert.doesNotMatch(
    source,
    /fontFamily\s*:\s*['"]Roboto['"]/,
    `${path.relative(ROOT, file)} still uses the retired Roboto family`
  );

  const entryPattern =
    /([A-Za-z_$][\w$]*)\s*:\s*\{([^{}]*fontFamily\s*:\s*FONT_ALIASES\.\w+\[([^\]]+)\][^{}]*)\}/g;
  for (const entry of source.matchAll(entryPattern)) {
    const [, key, body, rawAlias] = entry;
    const alias = rawAlias.trim().replace(/^['"]|['"]$/g, '');
    const weight = alias.split(/\s+/)[0];
    const isItalic = alias.includes('italic');
    const relative = path.relative(ROOT, file);

    const actualWeight = body.match(/fontWeight\s*:\s*['"]?(\d{3})/);
    assert.ok(actualWeight, `${relative}:${key} has no explicit fontWeight`);
    assert.equal(actualWeight[1], weight, `${relative}:${key} weight does not match its font alias`);

    const actualStyle = body.match(/fontStyle\s*:\s*['"](italic|normal)['"]/);
    if (isItalic) {
      assert.equal(actualStyle?.[1], 'italic', `${relative}:${key} needs fontStyle: 'italic'`);
    } else {
      assert.notEqual(actualStyle?.[1], 'italic', `${relative}:${key} must not synthesise italic`);
    }
  }
}

assert.doesNotMatch(appFonts, /roboto/i, 'APP_FONTS still registers a non-approved family');

console.log(
  `font-assets: PASS (${checked} static TTF files, 4 OFL licenses, no Roboto, explicit weight/italic alignment)`
);

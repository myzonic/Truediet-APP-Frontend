const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const app = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8')).expo;
const eas = JSON.parse(fs.readFileSync(path.join(root, 'eas.json'), 'utf8'));

test('iOS app identity and artwork are configured', () => {
  assert.equal(app.name, 'True Diet');
  assert.equal(app.version, '1.0.0');
  assert.equal(app.ios.bundleIdentifier, 'com.truediet.truedietwelcome');
  assert.equal(app.ios.buildNumber, '1');
  assert.equal(
    app.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === 'expo-build-properties')[1].ios.deploymentTarget,
    '16.4',
  );
  for (const asset of [app.icon, app.splash.image]) {
    assert.ok(fs.existsSync(path.join(root, asset)), `missing ${asset}`);
  }
});

test('EAS has separate simulator and signed production iOS profiles', () => {
  assert.equal(eas.cli.appVersionSource, 'local');
  assert.equal(eas.build['ios-simulator'].ios.simulator, true);
  assert.equal(eas.build['ios-simulator'].ios.image, 'sdk-54');
  assert.equal(eas.build.production.autoIncrement, true);
  assert.equal(eas.build.production.ios.image, 'sdk-54');
  assert.ok(eas.submit.production);
});

test('iOS declares microphone use for optional voice notes and omits unused camera access', () => {
  assert.equal(app.ios.infoPlist.NSCameraUsageDescription, undefined);
  assert.match(app.ios.infoPlist.NSMicrophoneUsageDescription, /voice meal note/);
});


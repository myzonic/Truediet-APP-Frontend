const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

test('resource, class and podcast lists use object records instead of tuple destructuring', () => {
  const source = fs.readFileSync(path.join(root, 'src/screens/resources/ResourceScreens.tsx'), 'utf8');
  assert.match(source, /hub\.map\(\(item\)/);
  assert.match(source, /recorded\.map\(\(item:any\)/);
  assert.match(source, /episodes\.map\(\(episode:any\)/);
  assert.match(source, /webinarSessions\.filter\(\(w:WebinarSession\)=>!w\.live\)/);
  assert.doesNotMatch(source, /recorded\.map\(\(\[title,meta,live,detail\]/);
  assert.doesNotMatch(source, /episodes\.map\(\(\[title,meta,id\]/);
});

test('offline message fallback is scoped to the authenticated user', () => {
  const messages = fs.readFileSync(path.join(root, 'src/lib/messages.ts'), 'utf8');
  assert.match(messages, /MESSAGES_KEY_PREFIX = 'truediet\.messages\.v1\.'/);
  assert.match(messages, /messagesKey\(userId/);
  assert.match(messages, /if \(!messagesKey\(userId\)\) throw error/);
});

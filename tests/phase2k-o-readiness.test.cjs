const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

test('Phase 2K-O specifications exist and keep unimplemented surfaces explicit', () => {
  for (const file of [
    'PHASE_2K_O_FEATURE_GAP_REVIEW.md',
    'PHASE_2K_O_SCANNER_IMPLEMENTATION_SPEC.md',
    'PHASE_2K_O_ADMIN_IMPLEMENTATION_SPEC.md',
    'PHASE_2K_O_CLINICAL_APPROVAL_WORKFLOW.md',
    'PHASE_2K_O_EXTERNAL_INTEGRATION_CHECKLIST.md',
  ]) {
    assert.ok(fs.existsSync(path.join(root, file)), file);
  }
  const review = fs.readFileSync(path.join(root, 'PHASE_2K_O_FEATURE_GAP_REVIEW.md'), 'utf8');
  assert.match(review, /Nutrition Facts scanner.*NOT IMPLEMENTED/);
  assert.match(review, /Admin console.*NOT IMPLEMENTED/);
  assert.match(review, /Backup\/disaster recovery.*BLOCKED/);
});

test('clinical register remains a 61-entry pending approval register', () => {
  const claims = fs.readFileSync(path.join(root, 'TRUE_DIET_CLINICAL_CLAIM_REVIEW.md'), 'utf8');
  const ids = [...claims.matchAll(/^\| ([A-Z]{3}-\d{3}) \|/gm)].map((m) => m[1]);
  assert.equal(new Set(ids).size, 61);
  assert.match(claims, /Not approved.*no claim in this register has been clinically approved/i);
});

test('scanner specification requires privacy and correction controls', () => {
  const spec = fs.readFileSync(path.join(root, 'PHASE_2K_O_SCANNER_IMPLEMENTATION_SPEC.md'), 'utf8');
  assert.match(spec, /user can edit every parsed field/i);
  assert.match(spec, /without retaining the raw image/i);
  assert.match(spec, /not a diagnosis or individualized clinical recommendation/i);
});

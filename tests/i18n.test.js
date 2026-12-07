const test = require('node:test');
const assert = require('node:assert/strict');

const {
  I18N_TRANSLATIONS,
  normalizeLanguage,
  setLanguage,
  getLanguage,
  t
} = require('../js/i18n.js');

test('language normalization only accepts English and French', () => {
  assert.equal(normalizeLanguage('fr'), 'fr');
  assert.equal(normalizeLanguage('fr-FR'), 'en');
  assert.equal(normalizeLanguage('en'), 'en');
  assert.equal(normalizeLanguage('de'), 'en');
  assert.equal(normalizeLanguage(undefined), 'en');
});

test('translations switch without losing the English fallback', () => {
  setLanguage('en');
  assert.equal(getLanguage(), 'en');
  assert.equal(t('Settings'), 'Settings');

  setLanguage('fr');
  assert.equal(getLanguage(), 'fr');
  assert.equal(t('Settings'), 'Paramètres');
  assert.equal(t('Unknown text'), 'Unknown text');

  setLanguage('en');
});

test('placeholders are interpolated', () => {
  setLanguage('fr');
  assert.equal(t('Section {n}', { n: 3 }), 'Section 3');
  assert.equal(t('Question {n}', { n: 2 }), 'Question 2');
  assert.equal(t('Keep {missing} as is'), 'Keep {missing} as is');
  setLanguage('en');
});

test('every French entry is a non-empty string', () => {
  Object.entries(I18N_TRANSLATIONS.fr).forEach(([key, value]) => {
    assert.equal(typeof value, 'string', key);
    assert.ok(value.trim(), key);
  });
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DARK_THEME_COLOR,
  LIGHT_THEME_COLOR,
  getNextThemeMode,
  getThemeColorMeta,
  isValidThemeMode,
  resolveInitialTheme,
} from './theme';

test('isValidThemeMode accepts only light and dark strings', () => {
  assert.equal(isValidThemeMode('light'), true);
  assert.equal(isValidThemeMode('dark'), true);
  assert.equal(isValidThemeMode('system'), false);
  assert.equal(isValidThemeMode(null), false);
  assert.equal(isValidThemeMode(undefined), false);
});

test('resolveInitialTheme prioritizes explicit stored preference over OS preference', () => {
  assert.equal(resolveInitialTheme({ storedValue: 'light', prefersDark: true }), 'light');
  assert.equal(resolveInitialTheme({ storedValue: 'dark', prefersDark: false }), 'dark');
});

test('resolveInitialTheme falls back to OS preference when storage is empty or invalid', () => {
  assert.equal(resolveInitialTheme({ storedValue: null, prefersDark: true }), 'dark');
  assert.equal(resolveInitialTheme({ storedValue: null, prefersDark: false }), 'light');
  assert.equal(resolveInitialTheme({ storedValue: 'invalid', prefersDark: true }), 'dark');
});

test('getNextThemeMode toggles cleanly between light and dark', () => {
  assert.equal(getNextThemeMode('light'), 'dark');
  assert.equal(getNextThemeMode('dark'), 'light');
});

test('getThemeColorMeta returns matched canvas hex values', () => {
  assert.equal(getThemeColorMeta('light'), LIGHT_THEME_COLOR);
  assert.equal(getThemeColorMeta('dark'), DARK_THEME_COLOR);
});

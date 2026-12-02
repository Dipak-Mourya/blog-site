const { slugify } = require('../../src/utils/slug');

describe('slugify', () => {
  it('lowercases and joins words with dashes', () => {
    expect(slugify('Hello World')).toBe('hello-world');
  });

  it('strips accents and symbols', () => {
    expect(slugify('Café & Crème: 100% fun!')).toBe('cafe-creme-100-fun');
  });

  it('collapses repeated separators and trims the edges', () => {
    expect(slugify('  --Node.js   is __ great--  ')).toBe('nodejs-is-great');
  });

  it('falls back to "post" when nothing usable is left', () => {
    expect(slugify('!!!')).toBe('post');
  });
});

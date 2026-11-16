import { selectedMenuKey } from './adminMenu';

const B = '/adminPanel';
const items = [
  { key: B },
  { key: `${B}/matches?view=pending` },
  { key: `${B}/matches` },
  { key: `${B}/applications` },
  { key: `${B}/email` },
  { type: 'group', children: [{ key: `${B}/stadiums` }] },
];

describe('selectedMenuKey', () => {
  it('highlights the longest matching path, including pages missing from the old hard-coded list', () => {
    expect(selectedMenuKey(items, `${B}/applications`, '', B)).toBe(`${B}/applications`);
    expect(selectedMenuKey(items, `${B}/email/`, '', B)).toBe(`${B}/email`);
    expect(selectedMenuKey(items, `${B}/stadiums/12`, '', B)).toBe(`${B}/stadiums`);
    expect(selectedMenuKey(items, B, '', B)).toBe(B);
  });

  it('prefers a query key only when its parameters match', () => {
    expect(selectedMenuKey(items, `${B}/matches`, '?view=pending', B)).toBe(`${B}/matches?view=pending`);
    expect(selectedMenuKey(items, `${B}/matches`, '?view=approved', B)).toBe(`${B}/matches`);
    expect(selectedMenuKey(items, `${B}/matches`, '', B)).toBe(`${B}/matches`);
  });

  it('falls back for unknown pages', () => {
    expect(selectedMenuKey(items, '/elsewhere', '', B)).toBe(B);
  });
});

import { isInviteOnly, MATCH_VISIBILITY } from './matchVisibility';

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (k) => k }) }));

describe('isInviteOnly (sadece davetle açık maç)', () => {
  it('sunucudan gelen visibility = 1 kapalı maçtır', () => {
    expect(isInviteOnly({ visibility: MATCH_VISIBILITY.INVITE_ONLY })).toBe(true);
    expect(isInviteOnly({ visibility: '1' })).toBe(true);
  });

  it('açık maç ve alanı olmayan eski yanıtlar açık sayılır', () => {
    expect(isInviteOnly({ visibility: MATCH_VISIBILITY.PUBLIC })).toBe(false);
    expect(isInviteOnly({})).toBe(false);
    expect(isInviteOnly(null)).toBe(false);
  });
});

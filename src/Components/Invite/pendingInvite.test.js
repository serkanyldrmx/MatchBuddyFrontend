import { clearPendingInvite, PENDING_INVITE_TTL_MS, readPendingInvite, savePendingInvite } from './pendingInvite';

// api/invite → api/config → axios (ESM): Jest'te yalnızca anahtar gerekli
jest.mock('../../api/invite', () => ({ PENDING_INVITE_KEY: 'mb.pendingInvite' }));

const PENDING_INVITE_KEY = 'mb.pendingInvite';

describe('pendingInvite', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => jest.restoreAllMocks());

  it('saves and reads a fresh code', () => {
    savePendingInvite('ABC123');
    expect(readPendingInvite()).toBe('ABC123');
  });

  it('expires after 24 hours and removes the entry', () => {
    const now = Date.now();
    jest.spyOn(Date, 'now').mockReturnValue(now);
    savePendingInvite('OLD');
    Date.now.mockReturnValue(now + PENDING_INVITE_TTL_MS + 1);
    expect(readPendingInvite()).toBeNull();
    expect(localStorage.getItem(PENDING_INVITE_KEY)).toBeNull();
  });

  it('drops the legacy plain-string format', () => {
    localStorage.setItem(PENDING_INVITE_KEY, 'LEGACY');
    expect(readPendingInvite()).toBeNull();
    expect(localStorage.getItem(PENDING_INVITE_KEY)).toBeNull();
  });

  it('clears only the matching code when a code is given', () => {
    savePendingInvite('KEEP');
    clearPendingInvite('OTHER');
    expect(readPendingInvite()).toBe('KEEP');
    clearPendingInvite('KEEP');
    expect(readPendingInvite()).toBeNull();
  });
});

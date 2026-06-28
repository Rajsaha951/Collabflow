import { describe, it, expect } from 'vitest';
import { formatRelativeTime, initials, canEdit, canAdmin, truncate } from '../utils/index.js';
import { ROLES } from '../constants/index.js';

describe('formatRelativeTime', () => {
  it('returns "just now" for recent timestamps', () => {
    expect(formatRelativeTime(new Date())).toBe('just now');
  });

  it('returns minutes ago', () => {
    const d = new Date(Date.now() - 5 * 60_000);
    expect(formatRelativeTime(d)).toBe('5m ago');
  });

  it('returns hours ago', () => {
    const d = new Date(Date.now() - 3 * 3_600_000);
    expect(formatRelativeTime(d)).toBe('3h ago');
  });
});

describe('initials', () => {
  it('extracts initials from name', () => {
    expect(initials('John Doe')).toBe('JD');
  });

  it('falls back to email', () => {
    expect(initials('', 'alice@test.com')).toBe('AL');
  });

  it('handles single word name', () => {
    expect(initials('Alice')).toBe('AL');
  });
});

describe('canEdit', () => {
  it('returns true for editor', ()  => expect(canEdit(ROLES.EDITOR)).toBe(true));
  it('returns true for owner',  ()  => expect(canEdit(ROLES.OWNER)).toBe(true));
  it('returns false for viewer', () => expect(canEdit(ROLES.VIEWER)).toBe(false));
});

describe('canAdmin', () => {
  it('returns true for owner', ()   => expect(canAdmin(ROLES.OWNER)).toBe(true));
  it('returns true for admin', ()   => expect(canAdmin(ROLES.ADMIN)).toBe(true));
  it('returns false for editor', () => expect(canAdmin(ROLES.EDITOR)).toBe(false));
});

describe('truncate', () => {
  it('truncates long strings', () => {
    expect(truncate('hello world this is long', 10)).toBe('hello worl…');
  });

  it('leaves short strings unchanged', () => {
    expect(truncate('short', 60)).toBe('short');
  });
});

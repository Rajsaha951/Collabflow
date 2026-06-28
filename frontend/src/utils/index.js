import { ROLES } from '../constants/index.js';

export function formatRelativeTime(date) {
  const now = Date.now();
  const d   = new Date(date).getTime();
  const diff = now - d;

  if (diff < 60_000)          return 'just now';
  if (diff < 3_600_000)       return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000)      return `${Math.floor(diff / 3_600_000)}h ago`;
  if (diff < 7 * 86_400_000)  return `${Math.floor(diff / 86_400_000)}d ago`;

  return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatDate(date) {
  return new Date(date).toLocaleDateString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

export function initials(name = '', email = '') {
  if (name) return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  return email.slice(0, 2).toUpperCase();
}

export function canEdit(role) {
  return [ROLES.OWNER, ROLES.ADMIN, ROLES.EDITOR].includes(role);
}

export function canAdmin(role) {
  return [ROLES.OWNER, ROLES.ADMIN].includes(role);
}

export function truncate(str, n = 60) {
  return str?.length > n ? str.slice(0, n) + '…' : str;
}

export function classNames(...classes) {
  return classes.filter(Boolean).join(' ');
}

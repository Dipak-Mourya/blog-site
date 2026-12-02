export function formatDate(value) {
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function canEdit(user, authorId) {
  if (!user) return false;
  return user.role === 'admin' || user._id === authorId;
}

// Same name always gets the same colour, so avatars and post cards feel consistent.
const ACCENTS = [
  { avatar: 'bg-indigo-500', border: 'border-l-indigo-500' },
  { avatar: 'bg-violet-500', border: 'border-l-violet-500' },
  { avatar: 'bg-pink-500', border: 'border-l-pink-500' },
  { avatar: 'bg-emerald-500', border: 'border-l-emerald-500' },
  { avatar: 'bg-amber-500', border: 'border-l-amber-500' },
  { avatar: 'bg-sky-500', border: 'border-l-sky-500' },
  { avatar: 'bg-rose-500', border: 'border-l-rose-500' },
];

export function accentFor(text = '') {
  let hash = 0;
  for (const char of String(text)) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return ACCENTS[hash % ACCENTS.length];
}

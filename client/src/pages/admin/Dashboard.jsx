import { useEffect, useState } from 'react';
import { FileText, MessageSquare, Trash2, Users } from 'lucide-react';
import { adminApi } from '@/api/admin';
import { getErrorMessage } from '@/api/client';
import { Skeleton } from '@/components/ui/skeleton';
import ErrorMessage from '@/components/ErrorMessage';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .stats()
      .then(setStats)
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  if (error) return <ErrorMessage>{error}</ErrorMessage>;
  if (!stats) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <Skeleton key={n} className="h-32 rounded-xl" />
        ))}
      </div>
    );
  }

  const cards = [
    { label: 'Total users', value: stats.users, icon: Users, color: 'from-sky-500 to-blue-600' },
    {
      label: 'Total posts',
      value: stats.posts,
      icon: FileText,
      color: 'from-emerald-500 to-teal-600',
    },
    {
      label: 'Total comments',
      value: stats.comments,
      icon: MessageSquare,
      color: 'from-amber-500 to-orange-600',
    },
    {
      label: 'Deleted posts',
      value: stats.deletedPosts,
      icon: Trash2,
      color: 'from-rose-500 to-pink-600',
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, icon: Icon, color }) => (
        <div
          key={label}
          className={`relative overflow-hidden rounded-xl bg-linear-to-br ${color} p-5 text-white shadow-md`}
        >
          <Icon className="absolute -right-3 -top-3 size-20 opacity-20" />
          <p className="text-sm font-medium text-white/90">{label}</p>
          <p className="mt-2 text-4xl font-bold">{value}</p>
        </div>
      ))}
    </div>
  );
}

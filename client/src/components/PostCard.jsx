import { Link } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { accentFor, formatDate } from '@/utils';
import { cn } from '@/lib/utils';
import UserAvatar from './UserAvatar';

export default function PostCard({ post }) {
  const name = post.author?.name || 'Unknown';

  return (
    <Card
      className={cn(
        'border-l-4 transition-all hover:-translate-y-0.5 hover:shadow-lg',
        accentFor(name).border
      )}
    >
      <CardHeader>
        <CardTitle className="text-xl">
          <Link to={`/posts/${post.slug}`} className="hover:text-primary">
            {post.title}
          </Link>
        </CardTitle>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <UserAvatar name={name} className="size-6 text-xs" />
          <span className="font-medium text-foreground">{name}</span>
          <span>·</span>
          <span>{formatDate(post.createdAt)}</span>
          <span className="ml-auto flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
            <MessageSquare className="size-3" /> {post.commentCount ?? 0}
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm leading-relaxed text-muted-foreground">{post.excerpt}</p>
      </CardContent>
    </Card>
  );
}

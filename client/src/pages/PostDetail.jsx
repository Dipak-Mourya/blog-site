import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Pencil, Trash2 } from 'lucide-react';
import { postsApi } from '@/api/posts';
import { getErrorMessage } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import useConfirm from '@/hooks/useConfirm';
import { canEdit, formatDate } from '@/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import Comments from '@/components/Comments';
import ConfirmDialog from '@/components/ConfirmDialog';
import ErrorMessage from '@/components/ErrorMessage';

export default function PostDetail() {
  const { slug } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { dialogProps, confirm } = useConfirm();
  const [post, setPost] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setPost(null);
    postsApi
      .getBySlug(slug)
      .then(setPost)
      .catch((err) => setError(getErrorMessage(err)));
  }, [slug]);

  function askDelete() {
    confirm(
      { title: 'Delete this post?', description: 'It can be restored later by an admin.' },
      async () => {
        try {
          await postsApi.remove(post._id);
          toast.success('Post deleted');
          navigate(user.role === 'admin' ? '/admin/posts' : '/my-posts');
        } catch (err) {
          toast.error(getErrorMessage(err));
        }
      }
    );
  }

  if (error) return <ErrorMessage>{error}</ErrorMessage>;
  if (!post) return <Skeleton className="h-96 w-full" />;

  return (
    <Card>
      <CardContent className="pt-2">
        <h1 className="text-3xl font-bold tracking-tight">{post.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          By {post.author?.name || 'Unknown'} · {formatDate(post.createdAt)}
          {post.updatedAt !== post.createdAt && ` · edited ${formatDate(post.updatedAt)}`}
        </p>

        {canEdit(user, post.author?._id) && (
          <div className="mt-3 flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to={`/posts/${post.slug}/edit`}>
                <Pencil /> Edit
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={askDelete}
            >
              <Trash2 /> Delete
            </Button>
          </div>
        )}

        <div className="mt-6 whitespace-pre-wrap leading-7">{post.content}</div>

        <Comments postId={post._id} />
      </CardContent>
      <ConfirmDialog {...dialogProps} />
    </Card>
  );
}

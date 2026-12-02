import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { adminApi } from '@/api/admin';
import { postsApi } from '@/api/posts';
import { getErrorMessage } from '@/api/client';
import useConfirm from '@/hooks/useConfirm';
import { formatDate } from '@/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ConfirmDialog from '@/components/ConfirmDialog';
import ErrorMessage from '@/components/ErrorMessage';
import Pagination from '@/components/Pagination';

export default function Posts() {
  const { dialogProps, confirm } = useConfirm();
  const [posts, setPosts] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [includeDeleted, setIncludeDeleted] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    adminApi
      .posts({ page, limit: 10, includeDeleted })
      .then((res) => {
        setPosts(res.data.posts);
        setMeta(res.meta);
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [page, includeDeleted]);

  useEffect(load, [load]);

  async function run(action, successMessage) {
    try {
      await action();
      toast.success(successMessage);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  function askDelete(post) {
    confirm({ title: `Delete "${post.title}"?`, description: 'You can restore it afterwards.' }, () =>
      run(() => postsApi.remove(post._id), 'Post deleted')
    );
  }

  return (
    <div>
      <label className="mb-4 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={includeDeleted}
          onChange={(e) => {
            setPage(1);
            setIncludeDeleted(e.target.checked);
          }}
        />
        Show deleted posts
      </label>

      <ErrorMessage>{error}</ErrorMessage>

      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Author</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {posts.map((post) => (
              <TableRow key={post._id} className={post.isDeleted ? 'text-muted-foreground' : ''}>
                <TableCell className="font-medium">
                  {post.isDeleted ? (
                    post.title
                  ) : (
                    <Link to={`/posts/${post.slug}`} className="hover:underline">
                      {post.title}
                    </Link>
                  )}
                </TableCell>
                <TableCell>{post.author?.name || 'Deleted user'}</TableCell>
                <TableCell>{formatDate(post.createdAt)}</TableCell>
                <TableCell>
                  {post.isDeleted ? (
                    <Badge variant="destructive">Deleted {formatDate(post.deletedAt)}</Badge>
                  ) : (
                    <Badge variant="secondary">Live</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {post.isDeleted ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => run(() => adminApi.restorePost(post._id), 'Post restored')}
                    >
                      <RotateCcw /> Restore
                    </Button>
                  ) : (
                    <>
                      <Button asChild variant="ghost" size="sm">
                        <Link to={`/posts/${post.slug}/edit`}>
                          <Pencil /> Edit
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => askDelete(post)}
                      >
                        <Trash2 /> Delete
                      </Button>
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Pagination meta={meta} onChange={setPage} />
      <ConfirmDialog {...dialogProps} />
    </div>
  );
}

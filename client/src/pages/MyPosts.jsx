import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Pencil, PenSquare, Trash2 } from 'lucide-react';
import { postsApi } from '@/api/posts';
import { getErrorMessage } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import useConfirm from '@/hooks/useConfirm';
import { formatDate } from '@/utils';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ConfirmDialog from '@/components/ConfirmDialog';
import ErrorMessage from '@/components/ErrorMessage';
import Pagination from '@/components/Pagination';

export default function MyPosts() {
  const { user } = useAuth();
  const { dialogProps, confirm } = useConfirm();
  const [posts, setPosts] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    postsApi
      .list({ author: user._id, page, limit: 10 })
      .then((res) => {
        setPosts(res.data.posts);
        setMeta(res.meta);
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [user._id, page]);

  useEffect(load, [load]);

  function askDelete(post) {
    confirm(
      { title: `Delete "${post.title}"?`, description: 'It can be restored later by an admin.' },
      async () => {
        try {
          await postsApi.remove(post._id);
          toast.success('Post deleted');
          load();
        } catch (err) {
          toast.error(getErrorMessage(err));
        }
      }
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">My posts</h1>
        <Button asChild>
          <Link to="/posts/new">
            <PenSquare /> New post
          </Link>
        </Button>
      </div>

      <ErrorMessage>{error}</ErrorMessage>
      {posts.length === 0 && !error && (
        <p className="text-muted-foreground">You have not written anything yet.</p>
      )}

      {posts.length > 0 && (
        <Card className="py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Comments</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {posts.map((post) => (
                <TableRow key={post._id}>
                  <TableCell className="font-medium">
                    <Link to={`/posts/${post.slug}`} className="hover:underline">
                      {post.title}
                    </Link>
                  </TableCell>
                  <TableCell>{formatDate(post.createdAt)}</TableCell>
                  <TableCell>{post.commentCount ?? 0}</TableCell>
                  <TableCell className="text-right">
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
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <Pagination meta={meta} onChange={setPage} />
      <ConfirmDialog {...dialogProps} />
    </div>
  );
}

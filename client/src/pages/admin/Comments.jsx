import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Trash2 } from 'lucide-react';
import { adminApi } from '@/api/admin';
import { commentsApi } from '@/api/posts';
import { getErrorMessage } from '@/api/client';
import useConfirm from '@/hooks/useConfirm';
import { formatDate } from '@/utils';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ConfirmDialog from '@/components/ConfirmDialog';
import ErrorMessage from '@/components/ErrorMessage';
import Pagination from '@/components/Pagination';

export default function AdminComments() {
  const { dialogProps, confirm } = useConfirm();
  const [comments, setComments] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    adminApi
      .comments({ page, limit: 10 })
      .then((res) => {
        setComments(res.data.comments);
        setMeta(res.meta);
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [page]);

  useEffect(load, [load]);

  function askDelete(id) {
    confirm({ title: 'Delete this comment?' }, async () => {
      try {
        await commentsApi.remove(id);
        toast.success('Comment deleted');
        load();
      } catch (err) {
        toast.error(getErrorMessage(err));
      }
    });
  }

  return (
    <div>
      <ErrorMessage>{error}</ErrorMessage>
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Comment</TableHead>
              <TableHead>Author</TableHead>
              <TableHead>Post</TableHead>
              <TableHead>Date</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {comments.map((c) => (
              <TableRow key={c._id}>
                <TableCell className="max-w-xs truncate">{c.content}</TableCell>
                <TableCell>{c.author?.name || 'Deleted user'}</TableCell>
                <TableCell>
                  {c.post ? (
                    <Link to={`/posts/${c.post.slug}`} className="hover:underline">
                      {c.post.title}
                    </Link>
                  ) : (
                    '-'
                  )}
                </TableCell>
                <TableCell>{formatDate(c.createdAt)}</TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => askDelete(c._id)}
                  >
                    <Trash2 /> Delete
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      {comments.length === 0 && !error && (
        <p className="mt-4 text-sm text-muted-foreground">No comments yet.</p>
      )}
      <Pagination meta={meta} onChange={setPage} />
      <ConfirmDialog {...dialogProps} />
    </div>
  );
}

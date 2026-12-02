import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Pencil, Trash2 } from 'lucide-react';
import { commentsApi } from '@/api/posts';
import { getErrorMessage } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import useConfirm from '@/hooks/useConfirm';
import { canEdit, formatDate } from '@/utils';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import ConfirmDialog from './ConfirmDialog';
import UserAvatar from './UserAvatar';
import ErrorMessage from './ErrorMessage';
import Pagination from './Pagination';

function CommentItem({ comment, onUpdated, onDeleted }) {
  const { user } = useAuth();
  const { dialogProps, confirm } = useConfirm();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(comment.content);

  async function save() {
    try {
      const updated = await commentsApi.update(comment._id, text);
      onUpdated(updated);
      setEditing(false);
      toast.success('Comment updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  function askDelete() {
    confirm({ title: 'Delete this comment?' }, async () => {
      try {
        await commentsApi.remove(comment._id);
        onDeleted(comment._id);
        toast.success('Comment deleted');
      } catch (err) {
        toast.error(getErrorMessage(err));
      }
    });
  }

  const name = comment.author?.name || 'Deleted user';

  return (
    <li className="flex gap-3 py-4">
      <UserAvatar name={name} />

      <div className="min-w-0 flex-1">
        <p className="text-sm">
          <span className="font-medium">{name}</span>{' '}
          <span className="text-muted-foreground">· {formatDate(comment.createdAt)}</span>
        </p>

        {editing ? (
          <div className="mt-2 space-y-2">
            <Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} />
            <div className="flex gap-2">
              <Button size="sm" onClick={save}>
                Save
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <p className="mt-1 whitespace-pre-wrap text-sm">{comment.content}</p>
        )}

        {!editing && canEdit(user, comment.author?._id) && (
          <div className="mt-1 flex gap-1">
            <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
              <Pencil /> Edit
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={askDelete}
            >
              <Trash2 /> Delete
            </Button>
          </div>
        )}
      </div>
      <ConfirmDialog {...dialogProps} />
    </li>
  );
}

export default function Comments({ postId }) {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const res = await commentsApi.list(postId, { page, limit: 10 });
    setComments(res.data.comments);
    setMeta(res.meta);
  }, [postId, page]);

  useEffect(() => {
    load().catch((err) => setError(getErrorMessage(err)));
  }, [load]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await commentsApi.create(postId, text);
      setText('');
      if (page === 1) await load();
      else setPage(1);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <section className="mt-10 border-t pt-6">
      <h2 className="mb-4 text-lg font-semibold">Comments {meta ? `(${meta.total})` : ''}</h2>

      {user ? (
        <form className="mb-4 space-y-2" onSubmit={handleSubmit}>
          <Textarea
            rows={3}
            placeholder="Write a comment..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            required
          />
          <Button type="submit" size="sm">
            Post comment
          </Button>
        </form>
      ) : (
        <p className="mb-4 text-sm text-muted-foreground">
          <Link to="/login" className="text-primary underline-offset-4 hover:underline">
            Login
          </Link>{' '}
          to leave a comment.
        </p>
      )}

      <ErrorMessage>{error}</ErrorMessage>

      <ul className="divide-y">
        {comments.map((c) => (
          <CommentItem
            key={c._id}
            comment={c}
            onUpdated={(updated) =>
              setComments((list) => list.map((x) => (x._id === updated._id ? updated : x)))
            }
            onDeleted={() => load()}
          />
        ))}
      </ul>
      {comments.length === 0 && <p className="text-sm text-muted-foreground">No comments yet.</p>}

      <Pagination meta={meta} onChange={setPage} />
    </section>
  );
}

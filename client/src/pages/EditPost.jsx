import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { postsApi } from '@/api/posts';
import { getErrorMessage } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { canEdit } from '@/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import ErrorMessage from '@/components/ErrorMessage';
import PostForm from '@/components/PostForm';

export default function EditPost() {
  const { slug } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    postsApi
      .getBySlug(slug)
      .then(setPost)
      .catch((err) => setError(getErrorMessage(err)));
  }, [slug]);

  async function handleSubmit(form) {
    setError('');
    try {
      const updated = await postsApi.update(post._id, form);
      toast.success('Post updated');
      navigate(`/posts/${updated.slug}`);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  if (!post) return error ? <ErrorMessage>{error}</ErrorMessage> : <Skeleton className="h-96" />;
  if (!canEdit(user, post.author?._id)) {
    return <ErrorMessage>You can only edit your own posts.</ErrorMessage>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">Edit post</CardTitle>
      </CardHeader>
      <CardContent>
        <ErrorMessage>{error}</ErrorMessage>
        <PostForm
          initial={{ title: post.title, content: post.content }}
          onSubmit={handleSubmit}
          submitLabel="Save changes"
        />
      </CardContent>
    </Card>
  );
}

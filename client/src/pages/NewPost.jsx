import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { postsApi } from '@/api/posts';
import { getErrorMessage } from '@/api/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import ErrorMessage from '@/components/ErrorMessage';
import PostForm from '@/components/PostForm';

export default function NewPost() {
  const navigate = useNavigate();
  const [error, setError] = useState('');

  async function handleSubmit(form) {
    setError('');
    try {
      const post = await postsApi.create(form);
      toast.success('Post published');
      navigate(`/posts/${post.slug}`);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">New post</CardTitle>
      </CardHeader>
      <CardContent>
        <ErrorMessage>{error}</ErrorMessage>
        <PostForm onSubmit={handleSubmit} submitLabel="Publish" />
      </CardContent>
    </Card>
  );
}

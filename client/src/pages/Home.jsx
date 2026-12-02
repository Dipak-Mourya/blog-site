import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { postsApi } from '@/api/posts';
import { getErrorMessage } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import ErrorMessage from '@/components/ErrorMessage';
import Loading from '@/components/Loading';
import Pagination from '@/components/Pagination';
import PostCard from '@/components/PostCard';

export default function Home() {
  const [posts, setPosts] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    postsApi
      .list({ page, limit: 10, search: query || undefined })
      .then((res) => {
        setPosts(res.data.posts);
        setMeta(res.meta);
        setError('');
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [page, query]);

  function handleSearch(e) {
    e.preventDefault();
    setPage(1);
    setQuery(search.trim());
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Latest posts</h1>
        <form className="flex gap-2" onSubmit={handleSearch}>
          <Input
            className="w-56"
            placeholder="Search by title"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Button type="submit" variant="secondary">
            <Search /> Search
          </Button>
        </form>
      </div>

      <ErrorMessage>{error}</ErrorMessage>
      {loading && <Loading />}
      {!loading && posts.length === 0 && !error && (
        <p className="text-muted-foreground">No posts found.</p>
      )}

      <div className="space-y-4">
        {!loading && posts.map((post) => <PostCard key={post._id} post={post} />)}
      </div>

      <Pagination meta={meta} onChange={setPage} />
    </div>
  );
}

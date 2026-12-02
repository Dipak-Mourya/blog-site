import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="py-16 text-center">
      <p className="text-5xl font-bold">404</p>
      <h1 className="mt-2 text-xl font-semibold">Page not found</h1>
      <Button asChild className="mt-6">
        <Link to="/">Back to home</Link>
      </Button>
    </div>
  );
}

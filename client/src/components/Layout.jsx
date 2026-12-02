import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Newspaper, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import Sidebar from './Sidebar';

// Fixed sidebar on large screens, slide-out menu on small ones
export default function Layout({ children }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  // close the mobile menu after navigating
  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className="min-h-screen bg-linear-to-br from-indigo-50 via-background to-pink-50">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 shadow-xl transition-transform duration-200 lg:translate-x-0 lg:shadow-none',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <Sidebar />
      </aside>

      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-white/80 px-4 backdrop-blur lg:hidden">
          <Link to="/" className="flex items-center gap-2 font-bold text-indigo-700">
            <Newspaper className="size-5" /> BlogPortal
          </Link>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            {open ? <X /> : <Menu />}
          </Button>
        </header>

        <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">{children}</main>
      </div>
    </div>
  );
}

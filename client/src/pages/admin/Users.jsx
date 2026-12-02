import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Ban, CheckCircle2, Search, Trash2 } from 'lucide-react';
import { adminApi } from '@/api/admin';
import { getErrorMessage } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import useConfirm from '@/hooks/useConfirm';
import { formatDate } from '@/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ConfirmDialog from '@/components/ConfirmDialog';
import ErrorMessage from '@/components/ErrorMessage';
import Pagination from '@/components/Pagination';

export default function Users() {
  const { user: me } = useAuth();
  const { dialogProps, confirm } = useConfirm();
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    adminApi
      .users({ page, limit: 10, search: query || undefined })
      .then((res) => {
        setUsers(res.data.users);
        setMeta(res.meta);
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [page, query]);

  useEffect(load, [load]);

  async function run(action, successMessage) {
    setError('');
    try {
      await action();
      toast.success(successMessage);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  function askDelete(u) {
    confirm(
      {
        title: `Delete ${u.email}?`,
        description: 'Their posts will be soft deleted and their comments removed.',
      },
      () => run(() => adminApi.deleteUser(u._id), 'User deleted')
    );
  }

  return (
    <div>
      <form
        className="mb-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setQuery(search.trim());
        }}
      >
        <Input
          className="max-w-xs"
          placeholder="Search name or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Button type="submit" variant="secondary">
          <Search /> Search
        </Button>
      </form>

      <ErrorMessage>{error}</ErrorMessage>

      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Provider</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => {
              const isMe = u._id === me._id;
              return (
                <TableRow key={u._id}>
                  <TableCell className="font-medium">{u.name}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell className="capitalize">{u.provider}</TableCell>
                  <TableCell>
                    <Select
                      value={u.role}
                      disabled={isMe}
                      onValueChange={(role) =>
                        run(() => adminApi.updateUser(u._id, { role }), 'Role updated')
                      }
                    >
                      <SelectTrigger size="sm" className="w-24">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="user">user</SelectItem>
                        <SelectItem value="admin">admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Badge variant={u.isActive ? 'secondary' : 'destructive'}>
                      {u.isActive ? 'Active' : 'Disabled'}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatDate(u.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    {!isMe && (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            run(
                              () => adminApi.updateUser(u._id, { isActive: !u.isActive }),
                              u.isActive ? 'User disabled' : 'User enabled'
                            )
                          }
                        >
                          {u.isActive ? <Ban /> : <CheckCircle2 />}
                          {u.isActive ? 'Disable' : 'Enable'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => askDelete(u)}
                        >
                          <Trash2 /> Delete
                        </Button>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      <Pagination meta={meta} onChange={setPage} />
      <ConfirmDialog {...dialogProps} />
    </div>
  );
}

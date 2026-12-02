import { useEffect, useState } from 'react';
import { adminApi } from '@/api/admin';
import { getErrorMessage } from '@/api/client';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ErrorMessage from '@/components/ErrorMessage';
import Pagination from '@/components/Pagination';

export default function Activity() {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .activity({ page, limit: 20 })
      .then((res) => {
        setItems(res.data.activity);
        setMeta(res.meta);
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [page]);

  return (
    <div>
      <ErrorMessage>{error}</ErrorMessage>
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>When</TableHead>
              <TableHead>User</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>IP</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item._id}>
                <TableCell>{new Date(item.createdAt).toLocaleString()}</TableCell>
                <TableCell>{item.user ? item.user.email : 'Deleted user'}</TableCell>
                <TableCell>
                  <Badge variant="outline" className="font-mono">
                    {item.action}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">{item.ip}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      <Pagination meta={meta} onChange={setPage} />
    </div>
  );
}

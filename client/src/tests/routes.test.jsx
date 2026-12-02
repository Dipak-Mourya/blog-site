import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import ProtectedRoute from '../routes/ProtectedRoute';
import AdminRoute from '../routes/AdminRoute';

function renderAt(path, authValue) {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<p>login page</p>} />
          <Route path="/" element={<p>home page</p>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/my-posts" element={<p>my posts</p>} />
          </Route>
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<p>admin panel</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

const regularUser = { _id: '1', name: 'Asha', role: 'user' };
const adminUser = { _id: '2', name: 'Boss', role: 'admin' };

describe('ProtectedRoute', () => {
  it('sends guests to the login page', () => {
    renderAt('/my-posts', { user: null, loading: false });
    expect(screen.getByText('login page')).toBeInTheDocument();
  });

  it('shows the page to logged in users', () => {
    renderAt('/my-posts', { user: regularUser, loading: false });
    expect(screen.getByText('my posts')).toBeInTheDocument();
  });

  it('waits while the session is being restored', () => {
    renderAt('/my-posts', { user: null, loading: true });
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
    expect(screen.queryByText('login page')).not.toBeInTheDocument();
  });
});

describe('AdminRoute', () => {
  it('sends guests to the login page', () => {
    renderAt('/admin', { user: null, loading: false });
    expect(screen.getByText('login page')).toBeInTheDocument();
  });

  it('sends regular users back home', () => {
    renderAt('/admin', { user: regularUser, loading: false });
    expect(screen.getByText('home page')).toBeInTheDocument();
  });

  it('lets admins in', () => {
    renderAt('/admin', { user: adminUser, loading: false });
    expect(screen.getByText('admin panel')).toBeInTheDocument();
  });
});

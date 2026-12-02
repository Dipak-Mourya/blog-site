import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { Toaster } from './components/ui/sonner';
import ProtectedRoute from './routes/ProtectedRoute';
import AdminRoute from './routes/AdminRoute';
import Home from './pages/Home';
import PostDetail from './pages/PostDetail';
import Login from './pages/Login';
import Register from './pages/Register';
import NewPost from './pages/NewPost';
import EditPost from './pages/EditPost';
import MyPosts from './pages/MyPosts';
import NotFound from './pages/NotFound';
import AdminLayout from './pages/admin/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import Users from './pages/admin/Users';
import Posts from './pages/admin/Posts';
import AdminComments from './pages/admin/Comments';
import Activity from './pages/admin/Activity';

export default function App() {
  return (
    <Layout>
      <Toaster position="bottom-right" richColors />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/posts/:slug" element={<PostDetail />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/posts/new" element={<NewPost />} />
          <Route path="/posts/:slug/edit" element={<EditPost />} />
          <Route path="/my-posts" element={<MyPosts />} />
        </Route>

        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="users" element={<Users />} />
            <Route path="posts" element={<Posts />} />
            <Route path="comments" element={<AdminComments />} />
            <Route path="activity" element={<Activity />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}

import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';

import Home from './pages/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Browse from './pages/materials/Browse';
import Search from './pages/materials/Search';
import MaterialDetail from './pages/materials/MaterialDetail';
import Upload from './pages/materials/Upload';
import MyUploads from './pages/materials/MyUploads';
import EditMaterial from './pages/materials/EditMaterial';
import Quizzes from './pages/quizzes/Quizzes';
import CreateEditQuiz from './pages/quizzes/CreateEditQuiz';
import AttemptQuiz from './pages/quizzes/AttemptQuiz';
import QuizResults from './pages/quizzes/QuizResults';
import MyAttempts from './pages/quizzes/MyAttempts';
import AdminDashboard from './pages/admin/AdminDashboard';
import PrivacyPolicy from './pages/legal/PrivacyPolicy';
import Terms from './pages/legal/Terms';
import Forbidden from './pages/Forbidden';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<Terms />} />

        <Route path="/login" element={<Login />} />
        <Route path="/auth/login" element={<Login />} />
        <Route path="/register" element={<Navigate to="/auth/register" replace />} />
        <Route path="/auth/register" element={<Register />} />

        <Route element={<ProtectedRoute roles={['student', 'teacher', 'admin']} />}>
          <Route path="/browse" element={<Browse />} />
          <Route path="/materials/search" element={<Search />} />
          <Route path="/materials/:id" element={<MaterialDetail />} />
          <Route path="/quizzes" element={<Quizzes />} />
          <Route path="/quizzes/:id/attempt" element={<AttemptQuiz />} />
          <Route path="/quizzes/attempt/:attemptId/results" element={<QuizResults />} />
          <Route path="/my-attempts" element={<MyAttempts />} />
          <Route path="/quizzes/history" element={<MyAttempts />} />
        </Route>

        <Route element={<ProtectedRoute roles={['teacher', 'admin']} />}>
          <Route path="/upload" element={<Upload />} />
          <Route path="/my-uploads" element={<MyUploads />} />
          <Route path="/materials/:id/edit" element={<EditMaterial />} />
        </Route>

        <Route element={<ProtectedRoute roles={['teacher']} />}>
          <Route path="/quizzes/create" element={<CreateEditQuiz />} />
          <Route path="/quizzes/:id/edit" element={<CreateEditQuiz />} />
        </Route>

        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/materials/:id/edit" element={<EditMaterial />} />
        </Route>

        <Route path="/403" element={<Forbidden />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

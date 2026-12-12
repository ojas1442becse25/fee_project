import { lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import MainLayout from './components/layout/MainLayout'
import ProtectedRoute from './components/auth/ProtectedRoute'
import Home from './pages/Home/Home'
import NotFound from './pages/NotFound/NotFound'

const About = lazy(() => import('./pages/Static/About'))
const Features = lazy(() => import('./pages/Static/Features'))
const Contact = lazy(() => import('./pages/Static/Contact'))
const FAQ = lazy(() => import('./pages/Static/FAQ'))
const CareerDiscovery = lazy(() => import('./pages/CareerDiscovery/CareerDiscovery'))
const CareerResultsPage = lazy(() => import('./pages/CareerResults/CareerResultsPage'))
const CareerDetails = lazy(() => import('./pages/CareerDetails/CareerDetails'))
const Login = lazy(() => import('./pages/Login/Login'))
const DashboardLayout = lazy(() => import('./pages/Dashboard/DashboardLayout'))
const DashboardHome = lazy(() => import('./pages/Dashboard/DashboardHome'))
const ProfilePage = lazy(() => import('./pages/Dashboard/ProfilePage'))
const SavedCareers = lazy(() => import('./pages/Dashboard/SavedCareers'))

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="features" element={<Features />} />
          <Route path="contact" element={<Contact />} />
          <Route path="faq" element={<FAQ />} />
          <Route path="career-discovery" element={<CareerDiscovery />} />
          <Route path="career" element={<Navigate to="/career-discovery" replace />} />
          <Route path="assessment" element={<Navigate to="/career-discovery" replace />} />
          <Route path="career-recommendations" element={<CareerResultsPage />} />
          <Route path="recommendations" element={<Navigate to="/career-recommendations" replace />} />
          <Route path="career/results" element={<CareerResultsPage />} />
          <Route path="career/:careerSlug" element={<CareerDetails />} />
          <Route path="login" element={<Login />} />

          <Route path="profile" element={<Navigate to="/dashboard/profile" replace />} />
          <Route path="saved-careers" element={<Navigate to="/dashboard/saved-careers" replace />} />
          <Route element={<ProtectedRoute />}>
            <Route path="dashboard" element={<DashboardLayout />}>
              <Route index element={<DashboardHome />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="saved-careers" element={<SavedCareers />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

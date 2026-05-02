import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/common/ProtectedRoute'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import RedirectPage from './pages/RedirectPage'   // <-- NEW

// Claimant Advocate
import CADashboard from './pages/claimant-advocate/Dashboard'
import FileClaim from './pages/claimant-advocate/FileClaim'
import CACase from './pages/claimant-advocate/CaseDetail'

// Respondent Advocate
import RADashboard from './pages/respondent-advocate/Dashboard'
import RACase from './pages/respondent-advocate/CaseDetail'

// Insurer
import INSDashboard from './pages/insurer/Dashboard'
import INSCase from './pages/insurer/CaseDetail'
import Analytics from './pages/insurer/Analytics'

// Insurer Advocate
import IADashboard from './pages/insurer-advocate/Dashboard'
import IACase from './pages/insurer-advocate/CaseDetail'

// Investigator
import INVDashboard from './pages/investigator/Dashboard'
import INVCase from './pages/investigator/CaseDetail'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" toastOptions={{
          style: {
            background: '#1A1A28',
            color: '#F5F0E8',
            border: '1px solid #2A2A3A',
          }
        }} />
        <Routes>
          {/* Public */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/redirect" element={<RedirectPage />} />  {/* <-- NEW */}

          {/* Claimant Advocate */}
          <Route path="/ca" element={<ProtectedRoute role="claimant_advocate" />}>
            <Route path="dashboard" element={<CADashboard />} />
            <Route path="file-claim" element={<FileClaim />} />
            <Route path="case/:id" element={<CACase />} />
          </Route>

          {/* Respondent Advocate */}
          <Route path="/ra" element={<ProtectedRoute role="respondent_advocate" />}>
            <Route path="dashboard" element={<RADashboard />} />
            <Route path="case/:id" element={<RACase />} />
          </Route>

          {/* Insurer */}
          <Route path="/ins" element={<ProtectedRoute role="insurer" />}>
            <Route path="dashboard" element={<INSDashboard />} />
            <Route path="case/:id" element={<INSCase />} />
            <Route path="analytics" element={<Analytics />} />
          </Route>

          {/* Insurer Advocate */}
          <Route path="/ia" element={<ProtectedRoute role="insurer_advocate" />}>
            <Route path="dashboard" element={<IADashboard />} />
            <Route path="case/:id" element={<IACase />} />
          </Route>

          {/* Investigator */}
          <Route path="/inv" element={<ProtectedRoute role="investigator" />}>
            <Route path="dashboard" element={<INVDashboard />} />
            <Route path="case/:id" element={<INVCase />} />
          </Route>

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
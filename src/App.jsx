import { Routes, Route } from 'react-router-dom';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import NotFound from './components/NotFound';
import { AuthProvider } from './context/AuthContext';
import Login from './components/Login';
import CampaignList from './components/CampaignList';
import Ads from './components/Ads';
import ErrorBoundary from './components/ErrorBoundary';

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <NavBar />
        <Routes>
          <Route path='/' element={<Login />} />
          <Route
            path='/campaigns'
            element={
              <ProtectedRoute>
                <CampaignList />
              </ProtectedRoute>
            }
          />
          <Route
            path='/ads/:cid/:cname'
            element={
              <ProtectedRoute>
                <Ads />
              </ProtectedRoute>
            }
          />
          <Route path='*' element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;

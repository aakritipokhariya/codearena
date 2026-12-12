import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import { Spinner } from "./components/ui";
import { useAuth } from "./context/AuthContext";
import Dashboard from "./pages/Dashboard";
import Home from "./pages/Home";
import Leaderboard from "./pages/Leaderboard";
import Login from "./pages/Login";
import Problems from "./pages/Problems";
import Register from "./pages/Register";

// the editor page is loaded on demand (keeps the rest of the site fast)
const ProblemPage = lazy(() => import("./pages/ProblemPage"));

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="grid h-64 place-items-center"><Spinner /></div>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return children;
}

export default function App() {
  const location = useLocation();
  const fullScreen = location.pathname.startsWith("/problems/");

  return (
    <div className={fullScreen ? "flex h-screen flex-col" : "min-h-screen"}>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/problems" element={<Problems />} />
        <Route
          path="/problems/:slug"
          element={<Suspense fallback={<div className="grid flex-1 place-items-center"><Spinner className="h-8 w-8" /></div>}><ProblemPage /></Suspense>}
        />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import Navbar from "./components/Navbar";
import AmbientBackground from "./components/AmbientBackground";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Editor from "./pages/Editor";
import Article from "./pages/Article";
import "./App.css";

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <AmbientBackground />
          <div className="app-content">
            <Navbar />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Auth mode="login" />} />
            <Route path="/register" element={<Auth mode="register" />} />
            <Route path="/posts/:postId" element={<Article />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/editor/:postId" element={<Editor />} />
            </Route>
            <Route path="*" element={<main className="container page-message"><h1>Page not found</h1></main>} />
          </Routes>
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;




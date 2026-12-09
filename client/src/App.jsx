
import { Routes, Route, Navigate } from "react-router-dom";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import Dashboard from "./pages/Dashboard";
import Inbox from "./pages/Inbox";
import Knowledge from "./pages/Knowledge";
import Leads from "./pages/Leads";
import Analytics from "./pages/Analytics";
import ChatbotSettings from "./pages/ChatbotSettings";
import Workspace from "./pages/Workspace";
import TeamMembers from "./pages/TeamMembers";
import Embed from "./pages/Embed";

import PublicRoute from "./components/PublicRoute";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";

function App() {
  return (
    <Routes>
      {/* Public Landing Page */}
      <Route path="/" element={<Landing />} />

      {/* Public Authentication Routes */}
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* Email Verification Route */}
      <Route path="/verify-email" element={<VerifyEmail />} />

      {/* Public Chatbot Embed Route */}
      <Route path="/embed" element={<Embed />} />

      {/* Protected Dashboard Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/workspace" element={<Workspace />} />
          <Route path="/team-members" element={<TeamMembers />} />
          <Route path="/inbox" element={<Inbox />} />
          <Route path="/knowledge" element={<Knowledge />} />
          <Route path="/leads" element={<Leads />} />
          <Route path="/chatbot-settings" element={<ChatbotSettings />} />
          <Route path="/analytics" element={<Analytics />} />
        </Route>
      </Route>

      {/* Fallback Route */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;

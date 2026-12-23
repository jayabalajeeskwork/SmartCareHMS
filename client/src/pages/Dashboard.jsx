
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import "./Dashboard.css";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <h2>SmartCare HMS</h2>
        <button onClick={handleLogout}>Logout</button>
      </header>

      <main className="dashboard-content">
        <h1>Welcome, {user?.name}</h1>
        <p>Hospital ID: {user?.hospitalId}</p>
        <p>Role: {user?.role?.replace("_", " ")}</p>

        <div className="dashboard-welcome">
          <h2>Welcome to SmartCare</h2>
          <p>
            Your hospital management system is ready.
            Your role-specific dashboard will appear here.
          </p>
        </div>
      </main>
    </div>
  );
}


import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";

import AdminDashboard from "./pages/admin/AdminDashboard";
import UserManagement from "./pages/admin/UserManagement";
import PatientManagement from "./pages/admin/PatientManagement";
import AppointmentManagement from "./pages/admin/AppointmentManagement";
import DoctorManagement from "./pages/admin/DoctorManagement";
import AdminReports from "./pages/AdminReports";

import DoctorDashboard from "./pages/doctor/DoctorDashboard";
import DoctorAppointments from "./pages/doctor/DoctorAppointments";
import Consultation from "./pages/doctor/Consultation";
import DoctorLabRequests from "./pages/doctor/DoctorLabRequests";
import DoctorLabReports from "./pages/doctor/DoctorLabReports";

import LabRequests from "./pages/lab/LabRequests";
import LabReports from "./pages/lab/LabReports";

import MedicineManagement from "./pages/pharmacy/MedicineManagement";
import PrescriptionManagement from "./pages/pharmacy/PrescriptionManagement";

import LabTestManagement from "./pages/admin/LabTestManagement";
import BillingManagement from "./pages/admin/BillingManagement";

import PatientDashboard from "./pages/PatientDashboard";
import PatientAppointments from "./pages/PatientAppointments";
import PatientMedicalRecords from "./pages/PatientMedicalRecords";
import PatientLabReports from "./pages/PatientLabReports";
import PatientPrescriptions from "./pages/PatientPrescriptions";
import PatientBilling from "./pages/PatientBilling";
import PatientProfile from "./pages/PatientProfile";

import ProtectedRoute from "./components/ProtectedRoute";
import AdminSettings from "./pages/AdminSettings";

// Role redirect
function RoleRedirect() {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;

  if (user.role === "admin") return <Navigate to="/admin" replace />;
  if (user.role === "doctor") return <Navigate to="/doctor" replace />;
  if (user.role === "lab_staff") return <Navigate to="/lab/requests" replace />;

  if (user.role === "pharmacist") {
    return <Navigate to="/pharmacy/medicines" replace />;
  }

  if (user.role === "patient") {
    return <Navigate to="/patient" replace />;
  }

  return <Dashboard />;
}

// Admin routes
function AdminRoute() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Navigate to="/dashboard" replace />;
  return <AdminDashboard />;
}

function AdminUsersRoute() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Navigate to="/dashboard" replace />;
  return <UserManagement />;
}

function AdminPatientsRoute() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Navigate to="/dashboard" replace />;
  return <PatientManagement />;
}

function AdminAppointmentRoute() {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;

  if (user.role !== "admin" && user.role !== "receptionist") {
    return <Navigate to="/dashboard" replace />;
  }

  return <AppointmentManagement />;
}

function AdminDoctorRoute() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Navigate to="/dashboard" replace />;
  return <DoctorManagement />;
}

// Doctor routes
function DoctorDashboardRoute() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "doctor") return <Navigate to="/dashboard" replace />;
  return <DoctorDashboard />;
}

function DoctorAppointmentsRoute() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "doctor") return <Navigate to="/dashboard" replace />;
  return <DoctorAppointments />;
}

function DoctorConsultationRoute() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "doctor") return <Navigate to="/dashboard" replace />;
  return <Consultation />;
}

function DoctorLabRequestsRoute() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "doctor") return <Navigate to="/dashboard" replace />;
  return <DoctorLabRequests />;
}

function DoctorLabReportsRoute() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "doctor") return <Navigate to="/dashboard" replace />;
  return <DoctorLabReports />;
}

// Pharmacy routes
function PharmacyRoute() {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;

  if (user.role !== "pharmacist" && user.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return <MedicineManagement />;
}

function PharmacyPrescriptionRoute() {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;

  if (user.role !== "pharmacist") {
    return <Navigate to="/dashboard" replace />;
  }

  return <PrescriptionManagement />;
}

// Lab staff route
function LabStaffRoute({ children }) {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "lab_staff") return <Navigate to="/dashboard" replace />;

  return children;
}

// Main routes
function AppRoutes() {
  const { user } = useAuth();

  const dashboardPath = user
    ? user.role === "admin"
      ? "/admin"
      : user.role === "doctor"
      ? "/doctor"
      : user.role === "lab_staff"
      ? "/lab/requests"
      : user.role === "pharmacist"
      ? "/pharmacy/medicines"
      : user.role === "patient"
      ? "/patient"
      : "/dashboard"
    : "/login";

  return (
    <Routes>
      {/* Authentication */}
      <Route
        path="/login"
        element={user ? <Navigate to={dashboardPath} replace /> : <Login />}
      />

      <Route
        path="/register"
        element={user ? <Navigate to={dashboardPath} replace /> : <Register />}
      />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <RoleRedirect />
          </ProtectedRoute>
        }
      />

      {/* Admin */}
      <Route path="/admin" element={<ProtectedRoute><AdminRoute /></ProtectedRoute>} />

      <Route path="/admin/users" element={<ProtectedRoute><AdminUsersRoute /></ProtectedRoute>} />

      <Route path="/admin/patients" element={<ProtectedRoute><AdminPatientsRoute /></ProtectedRoute>} />

      <Route path="/admin/appointments" element={<ProtectedRoute><AdminAppointmentRoute /></ProtectedRoute>} />

      <Route path="/receptionist/appointments" element={<ProtectedRoute><AdminAppointmentRoute /></ProtectedRoute>} />

      <Route path="/admin/doctors" element={<ProtectedRoute><AdminDoctorRoute /></ProtectedRoute>} />

      <Route
        path="/admin/lab-tests"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <LabTestManagement />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/billing"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <BillingManagement />
          </ProtectedRoute>
        }
      />

      {/* Reports & Analytics */}
      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminReports />
          </ProtectedRoute>
        }
      />

      {/* Doctor */}
      <Route path="/doctor" element={<ProtectedRoute><DoctorDashboardRoute /></ProtectedRoute>} />

      <Route path="/doctor/appointments" element={<ProtectedRoute><DoctorAppointmentsRoute /></ProtectedRoute>} />

      <Route
        path="/doctor/consultations/:appointmentId"
        element={
          <ProtectedRoute>
            <DoctorConsultationRoute />
          </ProtectedRoute>
        }
      />

      <Route
        path="/doctor/lab-requests"
        element={
          <ProtectedRoute>
            <DoctorLabRequestsRoute />
          </ProtectedRoute>
        }
      />

      <Route
        path="/doctor/lab-reports"
        element={
          <ProtectedRoute>
            <DoctorLabReportsRoute />
          </ProtectedRoute>
        }
      />

      {/* Pharmacy */}
      <Route
        path="/pharmacy/medicines"
        element={
          <ProtectedRoute>
            <PharmacyRoute />
          </ProtectedRoute>
        }
      />

      <Route
        path="/pharmacy/prescriptions"
        element={
          <ProtectedRoute>
            <PharmacyPrescriptionRoute />
          </ProtectedRoute>
        }
      />

      {/* Lab staff */}
      <Route
        path="/lab/requests"
        element={
          <ProtectedRoute>
            <LabStaffRoute>
              <LabRequests />
            </LabStaffRoute>
          </ProtectedRoute>
        }
      />

      <Route
        path="/lab/reports"
        element={
          <ProtectedRoute>
            <LabStaffRoute>
              <LabReports />
            </LabStaffRoute>
          </ProtectedRoute>
        }
      />

      {/* Patient Portal */}
      <Route
        path="/patient"
        element={
          <ProtectedRoute allowedRoles={["patient"]}>
            <PatientDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/patient/appointments"
        element={
          <ProtectedRoute allowedRoles={["patient"]}>
            <PatientAppointments />
          </ProtectedRoute>
        }
      />

      <Route
        path="/patient/records"
        element={
          <ProtectedRoute allowedRoles={["patient"]}>
            <PatientMedicalRecords />
          </ProtectedRoute>
        }
      />

      <Route
        path="/patient/lab-reports"
        element={
          <ProtectedRoute allowedRoles={["patient"]}>
            <PatientLabReports />
          </ProtectedRoute>
        }
      />

      <Route
        path="/patient/prescriptions"
        element={
          <ProtectedRoute allowedRoles={["patient"]}>
            <PatientPrescriptions />
          </ProtectedRoute>
        }
      />

      <Route
        path="/patient/billing"
        element={
          <ProtectedRoute allowedRoles={["patient"]}>
            <PatientBilling />
          </ProtectedRoute>
        }
      />

      <Route
        path="/patient/profile"
        element={
          <ProtectedRoute allowedRoles={["patient"]}>
            <PatientProfile />
          </ProtectedRoute>
        }
      />
<Route
  path="/admin/settings"
  element={
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminSettings />
    </ProtectedRoute>
  }
/>
      {/* Default */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

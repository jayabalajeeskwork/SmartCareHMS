
import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  Droplet,
  HeartPulse,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  UserRound
} from "lucide-react";

import api from "../api/axios";
import AppLayout from "../components/AppLayout";
import "./PatientProfile.css";

function PatientProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/patient-portal/profile");
      setProfile(response.data.data || null);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load your profile."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    });
  };

  const getInitials = (name) => {
    if (!name) return "PT";

    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("");
  };

  const InfoItem = ({ icon: Icon, label, value }) => (
    <div className="patient-profile-info-item">
      <div className="patient-profile-info-icon">
        <Icon size={18} />
      </div>

      <div>
        <span>{label}</span>
        <strong>{value || "Not provided"}</strong>
      </div>
    </div>
  );

  return (
    <AppLayout>
      <div className="patient-profile-page">
        <div className="patient-profile-header">
          <div>
            <span className="patient-profile-eyebrow">
              PATIENT PORTAL
            </span>
            <h1>My Profile</h1>
            <p>View your registered personal and contact information.</p>
          </div>

          <button
            type="button"
            className="patient-profile-refresh"
            onClick={fetchProfile}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="patient-profile-error">{error}</div>
        )}

        {loading ? (
          <div className="patient-profile-message">
            Loading your profile...
          </div>
        ) : !profile ? (
          <div className="patient-profile-empty">
            <UserRound size={32} />
            <h3>Profile not available</h3>
            <p>Your profile information could not be found.</p>
          </div>
        ) : (
          <>
            <section className="patient-profile-identity">
              <div className="patient-profile-avatar">
                {getInitials(profile.name)}
              </div>

              <div className="patient-profile-identity-details">
                <h2>{profile.name || "Patient"}</h2>
                <span className="patient-profile-role">
                  Patient
                </span>
                <p>
                  Patient ID: {profile.userId || profile.patientId || "—"}
                </p>
              </div>

              <div className="patient-profile-active">
                <ShieldCheck size={16} />
                Active Account
              </div>
            </section>

            <section className="patient-profile-section">
              <div className="patient-profile-section-heading">
                <UserRound size={19} />
                <h3>Personal Information</h3>
              </div>

              <div className="patient-profile-info-grid">
                <InfoItem
                  icon={UserRound}
                  label="Full Name"
                  value={profile.name}
                />

                <InfoItem
                  icon={Phone}
                  label="Mobile Number"
                  value={profile.mobile}
                />

                <InfoItem
                  icon={CalendarDays}
                  label="Date of Birth"
                  value={formatDate(profile.dateOfBirth)}
                />

                <InfoItem
                  icon={UserRound}
                  label="Gender"
                  value={profile.gender}
                />

                <InfoItem
                  icon={Droplet}
                  label="Blood Group"
                  value={profile.bloodGroup}
                />
              </div>
            </section>

            <section className="patient-profile-section">
              <div className="patient-profile-section-heading">
                <MapPin size={19} />
                <h3>Contact Information</h3>
              </div>

              <div className="patient-profile-info-grid">
                <InfoItem
                  icon={MapPin}
                  label="Address"
                  value={profile.address}
                />
              </div>
            </section>

            <section className="patient-profile-section">
              <div className="patient-profile-section-heading">
                <HeartPulse size={19} />
                <h3>Emergency Contact</h3>
              </div>

              <div className="patient-profile-info-grid">
                <InfoItem
                  icon={Phone}
                  label="Emergency Contact"
                  value={profile.emergencyContact}
                />
              </div>
            </section>
          </>
        )}
      </div>
    </AppLayout>
  );
}

export default PatientProfile;

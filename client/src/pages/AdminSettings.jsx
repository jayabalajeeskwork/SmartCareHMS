import { useEffect, useState } from "react";
import { Save, RefreshCw, Settings } from "lucide-react";
import AppLayout from "../components/AppLayout";
import api from "../api/axios";
import "./AdminSettings.css";

const initialSettings = {
  hospitalName: "",
  registrationNumber: "",
  phone: "",
  email: "",
  website: "",
  logoUrl: "",
  address: "",
  city: "",
  state: "",
  postalCode: "",
  country: "India",
  openingTime: "09:00",
  closingTime: "18:00",
  workingDays: [],
  currency: "INR",
  timezone: "Asia/Kolkata",
  appointmentSlotMinutes: 15
};

const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];

function AdminSettings() {
  const [settings, setSettings] = useState(initialSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadSettings = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/admin/settings");

      setSettings({
        ...initialSettings,
        ...response.data.data
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load hospital settings"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setSettings((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleDayChange = (day) => {
    setSettings((prev) => ({
      ...prev,
      workingDays: prev.workingDays.includes(day)
        ? prev.workingDays.filter((item) => item !== day)
        : [...prev.workingDays, day]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setMessage("");
      setError("");

      const response = await api.put("/admin/settings", {
        ...settings,
        appointmentSlotMinutes: Number(
          settings.appointmentSlotMinutes
        )
      });

      setSettings({
        ...initialSettings,
        ...response.data.data
      });

      setMessage(
        response.data.message || "Settings saved successfully"
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save hospital settings"
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="settings-loading">
          Loading hospital settings...
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="admin-settings-page">
        <div className="settings-heading">
          <div>
            <h1>Hospital Settings</h1>
            <p>
              Manage hospital profile and general configuration.
            </p>
          </div>

          <button
            type="button"
            className="settings-refresh-btn"
            onClick={loadSettings}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {message && (
          <div className="settings-success">{message}</div>
        )}

        {error && (
          <div className="settings-error">{error}</div>
        )}

        <form onSubmit={handleSubmit}>
          <section className="settings-card">
            <div className="settings-card-title">
              <Settings size={20} />
              <div>
                <h2>Hospital Profile</h2>
                <p>Basic hospital information</p>
              </div>
            </div>

            <div className="settings-grid">
              <div className="settings-field">
                <label>Hospital Name</label>
                <input
                  name="hospitalName"
                  value={settings.hospitalName}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="settings-field">
                <label>Registration Number</label>
                <input
                  name="registrationNumber"
                  value={settings.registrationNumber}
                  onChange={handleChange}
                />
              </div>

              <div className="settings-field">
                <label>Hospital Logo URL</label>
                <input
                  name="logoUrl"
                  value={settings.logoUrl}
                  onChange={handleChange}
                  placeholder="https://example.com/logo.png"
                />
              </div>

              <div className="settings-field">
                <label>Website</label>
                <input
                  name="website"
                  value={settings.website}
                  onChange={handleChange}
                  placeholder="https://example.com"
                />
              </div>
            </div>
          </section>

          <section className="settings-card">
            <div className="settings-card-title">
              <div>
                <h2>Contact Information</h2>
                <p>Hospital communication details</p>
              </div>
            </div>

            <div className="settings-grid">
              <div className="settings-field">
                <label>Mobile Number</label>
                <input
                  name="phone"
                  value={settings.phone}
                  onChange={handleChange}
                  maxLength={10}
                  inputMode="numeric"
                  pattern="[0-9]{10}"
                  placeholder="10-digit mobile number"
                />
              </div>

              <div className="settings-field">
                <label>Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={settings.email}
                  onChange={handleChange}
                />
              </div>
            </div>
          </section>

          <section className="settings-card">
            <div className="settings-card-title">
              <div>
                <h2>Hospital Address</h2>
                <p>Registered hospital location</p>
              </div>
            </div>

            <div className="settings-grid">
              <div className="settings-field full-width">
                <label>Address</label>
                <textarea
                  name="address"
                  value={settings.address}
                  onChange={handleChange}
                  rows={3}
                />
              </div>

              <div className="settings-field">
                <label>City</label>
                <input
                  name="city"
                  value={settings.city}
                  onChange={handleChange}
                />
              </div>

              <div className="settings-field">
                <label>State</label>
                <input
                  name="state"
                  value={settings.state}
                  onChange={handleChange}
                />
              </div>

              <div className="settings-field">
                <label>PIN Code</label>
                <input
                  name="postalCode"
                  value={settings.postalCode}
                  onChange={handleChange}
                />
              </div>

              <div className="settings-field">
                <label>Country</label>
                <input
                  name="country"
                  value={settings.country}
                  onChange={handleChange}
                />
              </div>
            </div>
          </section>

          <section className="settings-card">
            <div className="settings-card-title">
              <div>
                <h2>Operating Hours</h2>
                <p>Hospital working schedule</p>
              </div>
            </div>

            <div className="settings-grid">
              <div className="settings-field">
                <label>Opening Time</label>
                <input
                  type="time"
                  name="openingTime"
                  value={settings.openingTime}
                  onChange={handleChange}
                />
              </div>

              <div className="settings-field">
                <label>Closing Time</label>
                <input
                  type="time"
                  name="closingTime"
                  value={settings.closingTime}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="settings-field working-days-field">
              <label>Working Days</label>

              <div className="working-days-list">
                {days.map((day) => (
                  <label key={day} className="working-day-option">
                    <input
                      type="checkbox"
                      checked={settings.workingDays.includes(day)}
                      onChange={() => handleDayChange(day)}
                    />
                    {day}
                  </label>
                ))}
              </div>
            </div>
          </section>

          <section className="settings-card">
            <div className="settings-card-title">
              <div>
                <h2>General Configuration</h2>
                <p>Basic application preferences</p>
              </div>
            </div>

            <div className="settings-grid">
              <div className="settings-field">
                <label>Currency</label>
                <select
                  name="currency"
                  value={settings.currency}
                  onChange={handleChange}
                >
                  <option value="INR">INR - Indian Rupee</option>
                  <option value="USD">USD - US Dollar</option>
                  <option value="EUR">EUR - Euro</option>
                </select>
              </div>

              <div className="settings-field">
                <label>Timezone</label>
                <select
                  name="timezone"
                  value={settings.timezone}
                  onChange={handleChange}
                >
                  <option value="Asia/Kolkata">
                    Asia/Kolkata
                  </option>
                  <option value="UTC">UTC</option>
                </select>
              </div>

              <div className="settings-field">
                <label>Appointment Slot Duration</label>
                <select
                  name="appointmentSlotMinutes"
                  value={settings.appointmentSlotMinutes}
                  onChange={handleChange}
                >
                  <option value={5}>5 minutes</option>
                  <option value={10}>10 minutes</option>
                  <option value={15}>15 minutes</option>
                  <option value={20}>20 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
              </div>
            </div>
          </section>

          <div className="settings-save-area">
            <button
              type="submit"
              className="settings-save-btn"
              disabled={saving}
            >
              <Save size={17} />
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}

export default AdminSettings;
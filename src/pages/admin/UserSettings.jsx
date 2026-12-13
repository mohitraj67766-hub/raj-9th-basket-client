// src/pages/admin/UserSettings.jsx
import { useState, useEffect } from "react";
import AdminSidebar from "../../components/global/admin/AdminSidebar";
import { Save, User } from "lucide-react";

const baseUrl = import.meta.env.VITE_APP_URL;

const UserSettings = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [successMsg, setSuccessMsg] = useState("");
  const [error, setError] = useState("");

  // Fetch current admin credentials
  useEffect(() => {
    const fetchUser = async () => {
      try {
        setLoading(true);
        const response = await fetch(`${baseUrl}/admin-user`, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to fetch admin credentials");
        }

        setUsername(data.resData.username);
        setPassword(data.resData.password);
        setLoading(false);
      } catch (err) {
        console.error("Fetch admin user error:", err);
        setError(err.message);
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  // Save updated admin username/password
  const handleSave = async () => {
    try {
      if (!username || !password) {
        setError("Username and password cannot be empty");
        return;
      }

      setLoading(true);
      setSuccessMsg("");
      setError("");

      const response = await fetch(`${baseUrl}/admin-user`, {
        method: "POST", // or PUT depending on backend
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to update credentials");
      }

      setSuccessMsg("Admin credentials updated successfully!");
      setLoading(false);
    } catch (err) {
      console.error("Save admin credentials error:", err);
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex pt-10">
      <AdminSidebar />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 ml-0 sm:ml-64">
        <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100 min-w-max">
          <h1 className="text-2xl font-bold text-gray-800 mb-6 flex items-center space-x-3">
            <User size={24} className="text-teal-600" />
            <span>User Settings</span>
          </h1>

          {loading && <p className="text-gray-500">Loading...</p>}

          {error && (
            <div className="mb-4 p-3 bg-red-100 text-red-700 border border-red-400 rounded-lg">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3 bg-green-100 text-green-700 border border-green-400 rounded-lg">
              {successMsg}
            </div>
          )}

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Username
            </label>
            <input
              type="text"
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Password
            </label>
            <input
              type="password"
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            onClick={handleSave}
            className="flex items-center space-x-2 px-6 py-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-lg transition-colors"
          >
            <Save size={18} />
            <span>Save Changes</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserSettings;

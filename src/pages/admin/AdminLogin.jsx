import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const baseUrl = import.meta.env.VITE_APP_URL;

const AdminLogin = () => {
  const [accessCode, setAccessCode] = useState(""); // For the 8-digit code
  const [accessGranted, setAccessGranted] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [codeError, setCodeError] = useState("");
  const navigate = useNavigate();

  const ACCESS_PASSWORD = "ooo#@8999"; // Your 8-digit access code

  // Handle access code check
  const handleCodeSubmit = (e) => {
    e.preventDefault();
    if (accessCode === ACCESS_PASSWORD) {
      setAccessGranted(true);
      setCodeError("");
    } else {
      setCodeError("Invalid access code");
    }
  };

  // Handle admin login
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${baseUrl}/admin-user/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message);
      }

      navigate("/orders");
    } catch {
      setError("Invalid username or password");
    }
  };

  // Render the access code form first
  if (!accessGranted) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-md bg-white p-6 sm:p-8 rounded-lg shadow-md border border-gray-200">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 text-center mb-6">
            Enter Access Code
          </h1>

          {codeError && (
            <p className="text-red-600 text-sm text-center mb-4">{codeError}</p>
          )}

          <form onSubmit={handleCodeSubmit} className="flex flex-col gap-4">
            <input
              type="password"
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value)}
              placeholder="Enter 8-digit code"
              className="w-full p-3 mt-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600 focus:border-green-600 transition-colors duration-200 text-base"
            
              required
            />
            <button
              type="submit"
              className="w-full bg-green-700 hover:bg-green-800 text-white font-semibold py-3 rounded-lg shadow-md transition-all duration-300"
            >
              Submit Code
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Render the normal admin login form after code is correct
  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md bg-white p-6 sm:p-8 rounded-lg shadow-md border border-gray-200">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 text-center mb-6">
          Admin Login
        </h1>

        {error && (
          <p className="text-red-600 text-sm text-center mb-4">{error}</p>
        )}

        <form onSubmit={handleLoginSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="username" className="text-sm font-medium text-gray-700">
              Username
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              className="w-full p-3 mt-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600 focus:border-green-600 transition-colors duration-200 text-base"
              required
              maxLength={20}
            />
          </div>

          <div>
            <label htmlFor="password" className="text-sm font-medium text-gray-700">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full p-3 mt-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600 focus:border-green-600 transition-colors duration-200 text-base"
              required
              maxLength={20}
            />
          </div>

          <button
            type="submit"
            className="w-full bg-green-700 hover:bg-green-800 text-white font-semibold py-3 rounded-lg shadow-md transition-all duration-300"
          >
            Log In
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;

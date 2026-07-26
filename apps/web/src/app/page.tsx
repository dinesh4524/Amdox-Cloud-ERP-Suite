"use client";

import React, { useState } from 'react';

export default function Home() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // Simple redirect simulation for testing
    setTimeout(() => {
      window.location.href = '/dashboard';
    }, 800);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0d0e12] px-4">
      <div className="max-w-md w-full space-y-8 bg-[#15171e] p-8 rounded-2xl border border-gray-800 shadow-2xl relative overflow-hidden">
        {/* Glow effect */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-indigo-500 rounded-full blur-[100px] opacity-30"></div>
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-purple-500 rounded-full blur-[100px] opacity-30"></div>

        <div className="relative">
          <div className="flex flex-col items-center">
            <div className="h-12 w-12 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <span className="text-white font-extrabold text-xl">A</span>
            </div>
            <h2 className="mt-6 text-center text-3xl font-extrabold text-white tracking-tight">
              Amdox Enterprise
            </h2>
            <p className="mt-2 text-center text-sm text-gray-400">
              AI-Powered Cloud ERP Suite
            </p>
          </div>

          <form className="mt-8 space-y-6" onSubmit={handleLogin}>
            <div className="rounded-md shadow-sm space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@amdox.com"
                  className="appearance-none relative block w-full px-3 py-3 border border-gray-800 placeholder-gray-600 text-white rounded-lg bg-[#0d0e12] focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="appearance-none relative block w-full px-3 py-3 border border-gray-800 placeholder-gray-600 text-white rounded-lg bg-[#0d0e12] focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all sm:text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-800 rounded bg-[#0d0e12]"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-400">
                  Remember me
                </label>
              </div>

              <div className="text-sm">
                <a href="#" className="font-medium text-indigo-400 hover:text-indigo-300">
                  Forgot password?
                </a>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-semibold rounded-lg text-white bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 shadow-lg shadow-indigo-500/20 active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {isLoading ? 'Signing in...' : 'Sign In to Dashboard'}
              </button>
            </div>
          </form>

          <div className="mt-6 flex flex-col items-center justify-center space-y-2 text-xs text-gray-500">
            <span>Demo credentials: <strong>admin@amdox.com</strong> / <strong>Password123!</strong></span>
            <span>Standard keycloak OIDC / SSO integrations enabled</span>
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import type { User } from '../types';
import { LockClosedIcon } from './icons';

interface LoginPageProps {
  onLogin: (user: User) => void;
  users: User[];
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin, users }) => {
  const [selectedUserId, setSelectedUserId] = useState<string>(users[0]?.id || '');
  const [password, setPassword] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [rememberMe, setRememberMe] = useState<boolean>(false);

  useEffect(() => {
    const rememberedId = localStorage.getItem('rememberedUserId');
    if (rememberedId && users.some(u => u.id === rememberedId)) {
        setSelectedUserId(rememberedId);
        setRememberMe(true);
    }
  }, [users]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const user = users.find(u => u.id === selectedUserId);
    if (user && user.password === password) {
      setError('');
      if (rememberMe) {
          localStorage.setItem('rememberedUserId', user.id);
      } else {
          localStorage.removeItem('rememberedUserId');
      }
      onLogin(user);
    } else {
      setError('Invalid password or user not found. Please try again.');
    }
  };

  if (users.length === 0) {
      return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white rounded-lg shadow-xl p-8 text-center">
                <h1 className="text-2xl font-bold text-slate-800">No Users Found</h1>
                <p className="text-slate-500 mt-2">The application has no user data. The headmaster needs to import data from the settings page.</p>
                <p className="text-slate-500 mt-2 text-sm">(Note: For initial setup, you might need to load default data.)</p>
            </div>
        </div>
      )
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-xl p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800">Student Attendance Tracker</h1>
          <p className="text-slate-500 mt-2">Please select your profile and enter your password (default: password123)</p>
        </div>
        
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label htmlFor="user-select" className="block text-sm font-medium text-slate-700">
              Select User
            </label>
            <div className="mt-1 relative">
                <select
                id="user-select"
                value={selectedUserId}
                onChange={(e) => {
                  setSelectedUserId(e.target.value);
                  setError('');
                  setPassword('');
                }}
                className="appearance-none block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                >
                {users.map(user => (
                    <option key={user.id} value={user.id}>
                    {user.name} ({user.role})
                    </option>
                ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-700">
                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                </div>
            </div>
          </div>

          <div>
            <label htmlFor="password-input" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <div className="mt-1 relative">
                <input
                    id="password-input"
                    type="password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError('');
                    }}
                    placeholder="Enter your password"
                    className="pl-3 pr-10 appearance-none block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                    required
                />
                 <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-400">
                    <LockClosedIcon className="h-5 w-5" />
                </div>
            </div>
          </div>
          
           <div className="flex items-center">
                <input
                    id="remember-me"
                    name="remember-me"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-slate-900">
                    Remember me
                </label>
            </div>


          {error && (
            <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-3" role="alert">
                <p className="text-sm">{error}</p>
            </div>
          )}

          <div>
            <button
              type="submit"
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Login
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
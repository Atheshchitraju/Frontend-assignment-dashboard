import React, { useState, useEffect } from 'react';
import RegisterForm from './components/RegisterForm';
import LoginForm from './components/LoginForm';
import Dashboard from './components/Dashboard';
import './index.css';

export default function App() {
  const [user, setUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [page, setPage] = useState('login');

  useEffect(() => {
    const savedUsers = JSON.parse(localStorage.getItem('users')) || [];
    const savedAssignments = JSON.parse(localStorage.getItem('assignments')) || [];
    const savedSession = JSON.parse(localStorage.getItem('session'));
    setUsers(savedUsers);
    setAssignments(savedAssignments);
    if (savedSession) {
      setUser(savedSession);
      setPage('dashboard');
    }
  }, []);

  const handleRegister = (newUser) => {
    const updated = [...users, newUser];
    setUsers(updated);
    localStorage.setItem('users', JSON.stringify(updated));
    alert('Registered successfully! Please login.');
    setPage('login');
  };

  const handleLogin = (cred) => {
    const found = users.find(u => u.collegeId === cred.collegeId && u.password === cred.password);
    if (found) {
      setUser(found);
      localStorage.setItem('session', JSON.stringify(found));
      setPage('dashboard');
    } else alert('Invalid credentials');
  };

  const handleLogout = () => {
    localStorage.removeItem('session');
    setUser(null);
    setPage('login');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      {page === 'register' && <RegisterForm onRegister={handleRegister} onSwitch={() => setPage('login')} />}
      {page === 'login' && <LoginForm onLogin={handleLogin} onSwitch={() => setPage('register')} />}
      {page === 'dashboard' && <Dashboard user={user} assignments={assignments} users={users} onLogout={handleLogout} />}
    </div>
  );
}

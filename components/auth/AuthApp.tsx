'use client';

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './Login';
import Signup from './Signup';
import Dashboard from './Dashboard';

function PublicRedirect() {
  return <Navigate to="/login" replace />;
}

export default function AuthApp() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PublicRedirect />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

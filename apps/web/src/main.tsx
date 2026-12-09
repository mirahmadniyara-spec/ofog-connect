import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import { ResetPassword } from './ui/ResetPassword';
import './ui/style.css';
const Screen = window.location.pathname === '/reset-password' ? ResetPassword : App;
createRoot(document.getElementById('root')!).render(<React.StrictMode><Screen /></React.StrictMode>);

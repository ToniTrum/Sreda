// <<<<<<< front_worker
// import React from 'react';import{createRoot}from'react-dom/client';import App from './app/App';import './styles/main.css';
// createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
// =======
import { createRoot } from "react-dom/client";
import { AppRouter } from "./app/router";
import "./app/style.css";

createRoot(document.getElementById("root")!).render(<AppRouter />);
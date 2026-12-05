import { employeeRoutes } from "../modules/employee/routes";
import { BrowserRouter, Routes, Route, Navigate, Link } from "react-router-dom";
import { mentorRoutes } from "../modules/mentor/routes";

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/mentor" replace />} />
        {mentorRoutes}
        {employeeRoutes}
        <Route
          path="*"
          element={<Link to="/mentor">Открыть кабинет администратора</Link>}
        />
      </Routes>
    </BrowserRouter>
  );
}


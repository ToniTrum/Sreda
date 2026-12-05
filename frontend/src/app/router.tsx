import { EmployeeSupport } from "../modules/employee/support/EmployeeSupport";
import { BrowserRouter, Routes, Route, Navigate, Link } from "react-router-dom";
import { mentorRoutes } from "../modules/mentor/routes";

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/mentor" replace />} />
        {mentorRoutes}
        <Route path="/employee/support" element={<EmployeeSupport />} />
        <Route
          path="*"
          element={<Link to="/mentor">Открыть кабинет администратора</Link>}
        />
      </Routes>
    </BrowserRouter>
  );
}

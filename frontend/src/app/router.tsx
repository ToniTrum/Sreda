import { employeeRoutes } from "../modules/employee/routes";
import { BrowserRouter, Routes, Route, Navigate, Link, useMatch } from "react-router-dom";
import { mentorRoutes } from "../modules/mentor/routes";


import employeeStyles from "../styles/main.css?inline";
import mentorStyles from "./style.css?inline";
function CabinetStyles() {
  const employeeHome = useMatch("/employee");
  return (
    <style>
      {"@layer cabinet {" + (employeeHome ? employeeStyles : mentorStyles) + "}"}
    </style>
  );
}
export function AppRouter() {
  return (
    <BrowserRouter>
      <CabinetStyles />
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

// <<<<<<< front_worker
// export type Page='today'|'path'|'lesson'|'practice'|'company'|'progress';
// export function readRoute(){const [page='today',id]=location.hash.slice(1).split('/');return {page:(['today','path','lesson','practice','company','progress'].includes(page)?page:'today') as Page,id}}
// export function navigate(page:Page,id?:string){location.hash=page+(id?'/'+id:'')}
// =======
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
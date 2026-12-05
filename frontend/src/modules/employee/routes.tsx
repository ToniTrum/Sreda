import EmployeeWorkspace from "../../app/App";
import { EmployeeRoute } from "./EmployeeRoute";
import { Practice } from "./practice/Practice";
import { Route } from "react-router-dom";
import { EmployeeSupport } from "./support/EmployeeSupport";

export const employeeRoutes = (
  <Route path="/employee">
    <Route index element={<EmployeeWorkspace />} />
    <Route path="route/:id" element={<EmployeeRoute />} />
    <Route path="practice/:id" element={<Practice />} />
    <Route path="support" element={<EmployeeSupport />} />
  </Route>
);

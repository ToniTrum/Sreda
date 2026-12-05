import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import EmployeeWorkspace from "../../app/App";
import { EmployeeRoute } from "./EmployeeRoute";
import { Practice } from "./practice/Practice";
import { Route } from "react-router-dom";
import { EmployeeSupport } from "./support/EmployeeSupport";
export const employeeRoutes = (_jsxs(Route, { path: "/employee", children: [_jsx(Route, { index: true, element: _jsx(EmployeeWorkspace, {}) }), _jsx(Route, { path: "route/:id", element: _jsx(EmployeeRoute, {}) }), _jsx(Route, { path: "practice/:id", element: _jsx(Practice, {}) }), _jsx(Route, { path: "support", element: _jsx(EmployeeSupport, {}) })] }));

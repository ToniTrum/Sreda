import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { employeeRoutes } from "../modules/employee/routes";
import { BrowserRouter, Routes, Route, Navigate, useMatch } from "react-router-dom";
import { mentorRoutes } from "../modules/mentor/routes";
import employeeStyles from "../styles/main.css?inline";
import mentorStyles from "./style.css?inline";
function CabinetStyles() {
    const employeeHome = useMatch("/employee");
    return (_jsx("style", { children: "@layer cabinet {" + (employeeHome ? employeeStyles : mentorStyles) + "}" }));
}
export function AppRouter() {
    return (_jsxs(BrowserRouter, { children: [_jsx(CabinetStyles, {}), _jsxs(Routes, { children: [_jsx(Route, { path: "/", element: _jsx(Navigate, { to: "/mentor", replace: true }) }), mentorRoutes, employeeRoutes, _jsx(Route, { path: "*", element: _jsx("p", { children: "\u0421\u0442\u0440\u0430\u043D\u0438\u0446\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430." }) })] })] }));
}

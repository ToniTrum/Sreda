import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { ServerPanel } from "./ServerPanel";
import { useEffect, useRef } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { BrandMark, Heading, Icon } from "../../shared/ui";
import { sections } from "./navigation";
export function MentorLayout() {
    const { pathname } = useLocation();
    const [, title, , description] = sections.find((s) => s[0] === (pathname.toLowerCase().split("/")[2] || "")) ?? sections[0];
    const mobile = useRef(null);
    useEffect(() => {
        document.title = "Среда · " + title;
        mobile.current?.querySelector(".active")?.scrollIntoView({
            block: "nearest",
            inline: "center",
        });
    }, [title]);
    const links = sections.map(([path, name, icon]) => (_jsxs(NavLink, { end: !path, className: "navlink", to: path ? "/mentor/" + path : "/mentor", children: [_jsx(Icon, { name: icon }), name] }, path)));
    return (_jsxs(_Fragment, { children: [_jsx("a", { className: "skip", href: "#main", children: "\u041A \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u043D\u0438\u044E" }), _jsxs("div", { className: "shell", children: [_jsxs(Link, { className: "brand", to: "/mentor", children: [_jsx(BrandMark, {}), "\u0441\u0440\u0435\u0434\u0430."] }), _jsxs("header", { className: "top", children: [_jsxs("div", { className: "top-label", children: ["\u041F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u043E \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0430 ", _jsx("span", { children: "/" }), _jsx("b", { children: title })] }), _jsxs("div", { className: "top-actions", children: [_jsx(Link, { to: "/employee", children: "\u041A\u0430\u0431\u0438\u043D\u0435\u0442 \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u0430" }), _jsx(Link, { className: "iconbutton", "aria-label": "\u041E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u044F", to: "/mentor/support", children: _jsx(Icon, { name: "help" }) })] })] }), _jsxs("aside", { className: "rail", children: [_jsx("nav", { "aria-label": "\u0420\u0430\u0437\u0434\u0435\u043B\u044B \u043A\u0430\u0431\u0438\u043D\u0435\u0442\u0430", children: links }), _jsx("div", { className: "rail-foot small", children: "\u0410\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440" })] }), _jsx("main", { id: "main", className: "main", tabIndex: -1, children: _jsxs("div", { className: "page", children: [_jsx(Heading, { title: title, subtitle: description }), pathname.split("/")[2] && !pathname.split("/")[3] && (_jsx(ServerPanel, { section: pathname.split("/")[2] || "" })), _jsx(Outlet, {})] }, pathname) }), _jsx("nav", { ref: mobile, className: "phonebar", "aria-label": "\u041C\u043E\u0431\u0438\u043B\u044C\u043D\u0430\u044F \u043D\u0430\u0432\u0438\u0433\u0430\u0446\u0438\u044F", children: links })] })] }));
}

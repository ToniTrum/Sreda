import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { BrandMark, Feedback, Icon } from "../shared/ui";
import { useEffect, useState } from "react";
import { Context } from "./providers";
import { navigate, readRoute } from "./employeeNavigation";
import { getEmployees, getRoadmap, getUser, getUsers, track, } from "../shared/api/employeeWorkspace";
import Dashboard from "../modules/employee/dashboard/Dashboard";
import Learning from "../modules/employee/learning/Learning";
import Practice from "../modules/employee/practice/PracticeOverview";
import Company from "../modules/employee/blueprint/Company";
import Progress from "../modules/employee/progress/Progress";
import Companion from "../modules/employee/companion/Companion";
const labels = [
    { page: "today", title: "Сегодня", icon: "sun" },
    { page: "path", title: "Мой путь", icon: "path" },
    { page: "practice", title: "Практика", icon: "work" },
    { page: "company", title: "Компания", icon: "company" },
    { page: "progress", title: "Мой прогресс", icon: "progress" },
];
export default function EmployeeWorkspace() {
    const [route, setRoute] = useState(readRoute());
    const [employees, setEmployees] = useState([]);
    const [people, setPeople] = useState([]);
    const [user, setUser] = useState(null);
    const [roadmap, setRoadmap] = useState(null);
    const [error, setError] = useState("");
    const [help, setHelp] = useState(false);
    useEffect(() => {
        const onHash = () => setRoute(readRoute());
        window.addEventListener("hashchange", onHash);
        return () => window.removeEventListener("hashchange", onHash);
    }, []);
    useEffect(() => {
        getUsers()
            .then(setPeople)
            .catch(() => { });
        getEmployees()
            .then((list) => {
            setEmployees(list);
            const requested = new URLSearchParams(location.search).get("employee");
            const saved = requested || localStorage.getItem("sreda-test-user");
            const next = list.find((u) => u.id === saved) || (requested ? undefined : list[0]);
            if (next)
                setUser(next);
            else
                setError(requested ? "Сотрудник по этой ссылке не найден." : "В базе нет сотрудников.");
        })
            .catch((e) => setError(e.message));
    }, []);
    async function refresh() {
        if (!user)
            return;
        try {
            const [u, r] = await Promise.all([getUser(user.id), getRoadmap(user.id)]);
            setUser(u);
            setRoadmap(r);
            setError("");
        }
        catch (e) {
            setError(e.message);
        }
    }
    useEffect(() => {
        if (!user)
            return;
        let active = true;
        const id = user.id;
        function reload() {
            getRoadmap(id)
                .then(data => { if (active)
                setRoadmap(data); })
                .catch(error => { if (active)
                setError(error.message); });
        }
        reload();
        void track(id, "page_view", { page: route.page });
        window.addEventListener("focus", reload);
        return () => { active = false; window.removeEventListener("focus", reload); };
    }, [user?.id, route.page]);
    function switchUser(id) {
        const next = employees.find((u) => u.id === id);
        if (!next)
            return;
        const url = new URL(location.href);
        url.searchParams.set("employee", id);
        history.replaceState(null, "", url);
        localStorage.setItem("sreda-test-user", id);
        setRoadmap(null);
        setUser(next);
        navigate("today");
    }
    function renderPage() {
        switch (route.page) {
            case "today":
                return _jsx(Dashboard, { employees: employees, people: people, switchUser: switchUser, openHelp: () => setHelp(true) });
            case "path":
                return _jsx(Learning, {});
            case "lesson":
                return _jsx(Learning, { blockId: route.id });
            case "practice":
                return _jsx(Practice, {});
            case "company":
                return _jsx(Company, { tab: route.id });
            case "progress":
                return _jsx(Progress, {});
        }
    }
    const content = user && roadmap ? (_jsxs(Context.Provider, { value: { user, roadmap, refresh }, children: [renderPage(), help && _jsx(Companion, { close: () => setHelp(false) })] })) : (_jsx(Feedback, { tone: error ? "error" : "loading", children: error || "Загружаем данные…" }));
    return (_jsxs("div", { className: "shell", children: [_jsxs("a", { href: "#today", className: "brand", "aria-label": "\u0421\u0440\u0435\u0434\u0430 \u2014 \u0441\u0435\u0433\u043E\u0434\u043D\u044F", children: [_jsx(BrandMark, {}), "\u0441\u0440\u0435\u0434\u0430."] }), _jsxs("header", { className: "top", children: [_jsxs("div", { className: "top-label", children: ["\u041F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u043E \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u0430 ", _jsx("span", { children: "/" }), _jsx("b", { children: labels.find((x) => x.page === route.page)?.title || "Мой путь" })] }), _jsxs("div", { className: "top-actions", children: [_jsx("a", { href: "/mentor", children: "\u041A\u0430\u0431\u0438\u043D\u0435\u0442 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0430" }), _jsxs("button", { className: "tool", onClick: () => setHelp(true), children: [_jsx(Icon, { name: "help" }), " ", _jsx("span", { children: "\u041F\u043E\u043C\u043E\u0449\u044C" })] }), _jsx("button", { className: "avatar", onClick: () => navigate("progress"), "aria-label": "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043F\u0440\u043E\u0444\u0438\u043B\u044C", children: user?.full_name
                                    .split(" ")
                                    .map((x) => x[0])
                                    .slice(0, 2)
                                    .join("") || "СР" })] })] }), _jsxs("aside", { className: "rail", children: [_jsx("nav", { "aria-label": "\u0420\u0430\u0437\u0434\u0435\u043B\u044B \u043A\u0430\u0431\u0438\u043D\u0435\u0442\u0430", children: labels.map((x) => (_jsxs("a", { href: "#" + x.page, className: "navlink " +
                                (route.page === x.page ||
                                    (route.page === "lesson" && x.page === "path")
                                    ? "active"
                                    : ""), children: [_jsx(Icon, { name: x.icon }), x.title] }, x.page))) }), _jsx("div", { className: "rail-foot", children: _jsx("span", { className: "navfoot", children: "\u041F\u0440\u0438\u043C\u043A\u043E\u043D\u0441\u0442\u0440\u0443\u043A\u0442 \u00B7 \u0430\u0434\u0430\u043F\u0442\u0430\u0446\u0438\u044F" }) })] }), _jsx("main", { className: "main", id: "main", children: content }), _jsx("nav", { className: "phonebar", "aria-label": "\u041C\u043E\u0431\u0438\u043B\u044C\u043D\u0430\u044F \u043D\u0430\u0432\u0438\u0433\u0430\u0446\u0438\u044F", children: labels.map((x) => (_jsxs("a", { href: "#" + x.page, className: route.page === x.page ? "active" : "", children: [_jsx(Icon, { name: x.icon }), x.title] }, x.page))) })] }));
}

import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from "react";
import { Card } from "./index";
export function TeamDirectory({ colleagues, actions }) {
    const [search, setSearch] = useState("");
    return (_jsxs(_Fragment, { children: [_jsxs("label", { className: "search-label", children: ["\u041F\u043E\u0438\u0441\u043A \u043F\u043E \u043A\u043E\u043B\u043B\u0435\u043A\u0442\u0438\u0432\u0443", _jsx("input", { className: "input", value: search, onChange: (e) => setSearch(e.target.value), placeholder: "\u0418\u043C\u044F, \u043E\u0442\u0434\u0435\u043B \u0438\u043B\u0438 \u0442\u0435\u043C\u0430 \u043A\u043E\u043D\u0441\u0443\u043B\u044C\u0442\u0430\u0446\u0438\u0438" })] }), _jsx("div", { className: "team-grid", children: colleagues
                    .filter((c) => [
                    c.full_name,
                    c.position,
                    c.department,
                    ...c.contact_topics,
                    ...c.can_help,
                    ...c.can_consult,
                ]
                    .join(" ")
                    .toLowerCase()
                    .includes(search.toLowerCase()))
                    .map((c) => (_jsxs(Card, { className: "person-card", children: [_jsxs("div", { className: "inline", children: [_jsx("span", { className: "person-avatar", children: c.full_name
                                        .split(" ")
                                        .map((x) => x[0])
                                        .slice(0, 2)
                                        .join("") }), _jsxs("div", { children: [_jsx("h2", { children: c.full_name }), _jsx("p", { className: "small", children: [c.position, c.department].filter(Boolean).join(" · ") })] })] }), _jsx("p", { className: "bodytext", children: c.responsibilities }), _jsxs("p", { children: [_jsx("b", { children: "\u041F\u043E\u043C\u043E\u0436\u0435\u0442:" }), " ", c.can_help.join(", ") ||
                                    c.contact_topics.join(", ") ||
                                    "Уточни у куратора"] }), _jsxs("p", { children: [_jsx("b", { children: "\u041F\u0440\u043E\u043A\u043E\u043D\u0441\u0443\u043B\u044C\u0442\u0438\u0440\u0443\u0435\u0442:" }), " ", c.can_consult.join(", ") || "Темы пока не указаны"] }), _jsxs("p", { className: "small", children: ["\u0412 \u043A\u043E\u043C\u043F\u0430\u043D\u0438\u0438 \u0441", " ", c.joined_at
                                    ? new Date(c.joined_at + "T00:00:00").toLocaleDateString("ru-RU", { month: "long", year: "numeric" })
                                    : "дата не указана"] }), actions?.(c)] }, c.id))) })] }));
}

import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { request } from "../../../shared/api/client";
import { positions } from "../../../shared/api/platform";
import { Remote } from "../../../shared/Remote";
import { Feedback } from "../../../shared/ui";
function Items({ list, empty }) {
    return list.length ? _jsx("ul", { children: list.map((text, i) => _jsx("li", { children: text }, i)) }) : _jsx("p", { children: empty });
}
function Mode({ llm }) {
    return _jsx("span", { className: "pill", children: llm ? "Анализ ИИ" : "Резервный анализ" });
}
function Loading({ label }) {
    return _jsxs(Feedback, { tone: "loading", children: [_jsx("progress", { "aria-label": label }), " ", label] });
}
function RoadmapAudit({ jobs }) {
    const [position, select] = useState(jobs[0]?.id ?? "");
    const [result, setResult] = useState();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    async function check() {
        if (!position || busy)
            return;
        setBusy(true);
        setResult(undefined);
        setError("");
        try {
            setResult(await request("ai/check-roadmap", { method: "POST", json: { position_id: position } }));
        }
        catch (e) {
            setError(e.message);
        }
        finally {
            setBusy(false);
        }
    }
    return _jsxs(_Fragment, { children: [jobs.length ? _jsxs(_Fragment, { children: [_jsxs("label", { children: ["\u0414\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u044C", _jsx("select", { value: position, disabled: busy, onChange: e => {
                                    select(e.target.value);
                                    setResult(undefined);
                                    setError("");
                                }, children: jobs.map(job => _jsx("option", { value: job.id, children: job.title }, job.id)) })] }), _jsx("button", { className: "primary", disabled: busy, onClick: check, children: "\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u043F\u043E\u043A\u0440\u044B\u0442\u0438\u0435" })] }) : _jsx("p", { children: "\u041F\u043E\u043A\u0430 \u043D\u0435\u0442 \u0434\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u0435\u0439 \u0434\u043B\u044F \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438." }), busy && _jsx(Loading, { label: "\u041F\u0440\u043E\u0432\u0435\u0440\u044F\u0435\u043C \u043F\u043E\u043A\u0440\u044B\u0442\u0438\u0435 \u0442\u0435\u043C\u2026" }), error && _jsx(Feedback, { tone: "error", children: error }), result && _jsxs(_Fragment, { children: [_jsxs("h3", { children: ["\u041F\u043E\u043A\u0440\u044B\u0442\u0438\u0435 \u0442\u0435\u043C \u00B7 ", result.coverage_score, "%"] }), _jsx(Mode, { llm: result.used_llm }), _jsx("h3", { children: "\u041F\u043E\u043A\u0440\u044B\u0442\u044B\u0435 \u0442\u0435\u043C\u044B" }), _jsx(Items, { list: result.covered_topics, empty: "\u041F\u043E\u043A\u0440\u044B\u0442\u044B\u0445 \u0442\u0435\u043C \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E." }), _jsx("h3", { children: "\u041F\u0440\u043E\u043F\u0443\u0449\u0435\u043D\u043D\u044B\u0435 \u0442\u0435\u043C\u044B" }), _jsx(Items, { list: result.missing_topics, empty: "\u041F\u0440\u043E\u043F\u0443\u0441\u043A\u043E\u0432 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E." }), _jsx("h3", { children: "\u0420\u0435\u043A\u043E\u043C\u0435\u043D\u0434\u0430\u0446\u0438\u0438 \u043F\u043E \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u043C\u0435" }), _jsx(Items, { list: result.recommendations, empty: "\u0420\u0435\u043A\u043E\u043C\u0435\u043D\u0434\u0430\u0446\u0438\u0439 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442." })] })] });
}
export function TrainingAnalytics() {
    const [data, setData] = useState();
    const [error, setError] = useState("");
    const [version, refresh] = useState(0);
    useEffect(() => {
        const controller = new AbortController();
        request("ai/analytics", { signal: controller.signal })
            .then(value => { if (!controller.signal.aborted)
            setData(value); })
            .catch(e => { if (!controller.signal.aborted)
            setError(e.message); });
        return () => controller.abort();
    }, [version]);
    return _jsxs(_Fragment, { children: [_jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u0418\u0418-\u0440\u0435\u043A\u043E\u043C\u0435\u043D\u0434\u0430\u0446\u0438\u0438 \u0438 \u0432\u044B\u0432\u043E\u0434\u044B" }), error ? _jsx(Feedback, { tone: "error", children: error }) : !data && _jsx(Loading, { label: "\u0410\u043D\u0430\u043B\u0438\u0437\u0438\u0440\u0443\u0435\u043C \u043E\u0431\u0443\u0447\u0435\u043D\u0438\u0435\u2026" }), data && _jsxs(_Fragment, { children: [_jsx(Mode, { llm: data.used_llm }), _jsxs("p", { children: ["\u0412\u0441\u0435\u0433\u043E \u043F\u043E\u043F\u044B\u0442\u043E\u043A \u00B7 ", data.total_attempts, "\u3000\u041D\u0435\u0443\u0434\u0430\u0447\u043D\u044B\u0445 \u00B7 ", data.failed_attempts, "\u3000\u041E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u0439 \u00B7 ", data.total_support_requests] }), _jsx(Items, { list: data.ai_recommendations, empty: "\u0420\u0435\u043A\u043E\u043C\u0435\u043D\u0434\u0430\u0446\u0438\u0439 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442." })] }), (data || error) && _jsx("button", { className: "secondary", onClick: () => {
                            setData(undefined);
                            setError("");
                            refresh(v => v + 1);
                        }, children: "\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0430\u043D\u0430\u043B\u0438\u0442\u0438\u043A\u0443" })] }), data && _jsxs(_Fragment, { children: [_jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u041F\u0440\u043E\u0431\u043B\u0435\u043C\u043D\u044B\u0435 \u0443\u0447\u0435\u0431\u043D\u044B\u0435 \u0431\u043B\u043E\u043A\u0438" }), data.problem_blocks.length ? data.problem_blocks.map(block => _jsx("div", { className: "row", children: _jsxs("div", { children: [_jsx("b", { children: block.block_title }), _jsxs("small", { children: ["\u041D\u0435\u0443\u0434\u0430\u0447\u043D\u044B\u0445 \u043F\u043E\u043F\u044B\u0442\u043E\u043A \u00B7 ", block.failed_attempts, " \u00B7 \u041E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u0439 \u00B7 ", block.support_questions] })] }) }, block.block_id)) : _jsx("p", { children: "\u041F\u0440\u043E\u0431\u043B\u0435\u043C\u043D\u044B\u0445 \u0431\u043B\u043E\u043A\u043E\u0432 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442." })] }), _jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u0412\u043E\u043F\u0440\u043E\u0441\u044B \u0441\u043E\u0442\u0440\u0443\u0434\u043D\u0438\u043A\u043E\u0432" }), _jsx(Items, { list: data.frequent_questions, empty: "\u0412\u043E\u043F\u0440\u043E\u0441\u043E\u0432 \u0438\u0437 \u043E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u0439 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442." })] })] }), _jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u0418\u0418-\u0430\u0443\u0434\u0438\u0442 \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u043C\u044B \u043E\u0431\u0443\u0447\u0435\u043D\u0438\u044F" }), _jsx(Remote, { load: positions, children: jobs => _jsx(RoadmapAudit, { jobs: jobs }) })] })] });
}

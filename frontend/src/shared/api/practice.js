import { request } from "./client";
export const enc = encodeURIComponent;
const post = (path, json) => request(path, { method: "POST", json });
export const blocks = () => request("blocks");
export const detail = (id) => request("blocks/" + enc(id));
export const users = () => request("users?role=employee");
export const attempts = (id) => request("employees/" + enc(id) + "/attempts");
export const card = (id) => "/mentor/employees/server/" + enc(id);
export function answer(task, employee_id, selected, text) {
    if (!text.trim() || !selected || !employee_id)
        throw Error("Заполните решение.");
    return post("tasks/" + enc(task) + "/submit", {
        employee_id,
        user_answer: { selected, text: text.trim() },
    });
}
export async function report(id) {
    const people = (await users()).filter((p) => !id || p.id === id);
    const rows = (await Promise.all(people.map((p) => attempts(p.id)))).flat();
    const details = await Promise.all((await blocks()).map((b) => detail(b.id)));
    return { people, rows, tasks: details.flatMap((b) => b.tasks) };
}
export function verify(id, score, passed, comment) {
    if (!Number.isInteger(score) || score < 0 || score > 100 || !comment.trim())
        throw Error("Проверьте балл и комментарий.");
    return request("attempts/" + id + "/verify", {
        method: "PATCH",
        json: { score, passed, comment: comment.trim() },
    });
}
export const verdicts = {
    in_progress: "Обучение продолжается",
    ready: "Готов к самостоятельной работе",
    extra_practice: "Нужна дополнительная практика",
    mentor_needed: "Продолжить с наставником",
};
export async function readiness(id, verdict, comment, observed) {
    if (!comment.trim())
        throw Error("Обоснуйте решение.");
    if (verdict === "ready") {
        const rows = await attempts(id);
        const tasks = new Set(rows.map((r) => r.task_id));
        const route = await request("employees/" + enc(id) + "/roadmap");
        if (!observed ||
            !route.total_steps ||
            !rows.length ||
            route.completed_steps < route.total_steps ||
            [...tasks].some((t) => !rows.some((r) => r.task_id === t && r.passed && r.manager_verified)))
            throw Error("Подтвердите реальную практику, завершение назначенных этапов и зачёт наставником по выполненным заданиям.");
    }
    return request("users/" + enc(id) + "/readiness", {
        method: "PATCH",
        json: { verdict, comment: comment.trim() },
    });
}

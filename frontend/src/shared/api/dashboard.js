import { materials, reports, tickets } from "./platform";
export async function overview() {
    const [people, questions, library] = await Promise.all([reports(), tickets(), materials()]);
    const assigned = people.filter(p => p.total_steps > 0);
    const review = people.flatMap(p => p.attempts.filter(a => !a.manager_verified).map(() => ({
        target: "employees/server/" + encodeURIComponent(p.employee_id),
        title: "Проверить работу", detail: p.full_name,
    })));
    const open = questions.filter(q => q.status === "open");
    const groups = [
        { label: "Работы на проверке", items: review },
        { label: "Открытые обращения", items: open.map(q => ({
                target: "support", title: "Ответить на вопрос", detail: q.employee_name + " · " + q.question,
            })) },
        { label: "Ожидают приёмки", items: assigned.filter(p => p.completed_steps === p.total_steps && p.readiness_verdict === "in_progress").map(p => ({
                target: "employees/server/" + encodeURIComponent(p.employee_id), title: "Провести приёмку", detail: p.full_name,
            })) },
    ];
    const queue = groups.flatMap(g => g.items);
    return {
        groups, queue, next: queue[0] ?? { target: library.length ? "employees" : "library",
            title: library.length ? "Открыть команду" : "Добавить инструкцию", detail: "Открытых задач пока нет." },
        materials: library, adapting: assigned.filter(p => p.readiness_verdict !== "ready").length,
        help: new Set(open.map(q => q.employee_id)).size,
        average: assigned.length ? Math.round(100 * assigned.reduce((sum, p) => sum + p.completed_steps / p.total_steps, 0) / assigned.length) + "%" : "Нет назначений",
    };
}

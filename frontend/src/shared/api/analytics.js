import { profile } from "./employee";
import { history } from "./acceptance";
import { loadTeam } from "../team";
import { list } from "../localLibrary";
const key = (id) => "sreda.skill.v1." + id;
export function nameSkill(id, name) {
    if (name.trim())
        localStorage.setItem(key(id), name.trim());
    else
        localStorage.removeItem(key(id));
}
export function report(employee) {
    const team = loadTeam();
    const blocks = list().flatMap((m) => m.blocks.map((b) => ({
        ...b,
        source: m.title,
        skill: localStorage.getItem(key(b.id)),
    })));
    const people = team.employees.filter((e) => !employee || e.id === employee);
    const tasks = people.flatMap((person) => {
        const { routes, attempts } = profile(person.id);
        const decision = history(person.id)[0];
        return routes.flatMap((route) => route.blocks.map((id) => {
            const block = blocks.find((b) => b.id === id);
            const index = decision?.proof.criteria.findIndex((c) => c.key === JSON.stringify([route.id, id]));
            const tries = attempts.filter((a) => a.blockId === id && a.roadmapId === route.id);
            return {
                person,
                route,
                id,
                block,
                tries,
                passed: tries.some((a) => a.status === "passed"),
                graded: tries.some((a) => a.status !== "pending"),
                decision,
                check: decision?.checks[index],
            };
        }));
    });
    const groups = new Map();
    for (const task of tasks) {
        const k = task.block?.skill
            ? "skill:" + task.block.skill.toLocaleLowerCase()
            : "block:" + task.id;
        if (!groups.has(k))
            groups.set(k, []);
        groups.get(k).push(task);
    }
    return { team, people, blocks, tasks, groups };
}
export function stats(tasks) {
    const attempts = tasks.flatMap((t) => t.tries);
    const first = tasks
        .map((t) => t.tries[0])
        .filter((a) => !!a && a.status !== "pending");
    const errors = new Map();
    for (const a of attempts)
        if (a.error.trim())
            errors.set(a.error.trim(), (errors.get(a.error.trim()) ?? 0) + 1);
    return {
        graded: tasks.filter((t) => t.graded).length,
        passed: tasks.filter((t) => t.passed).length,
        total: attempts.length,
        pending: attempts.filter((a) => a.status === "pending").length,
        first: first.length,
        success: first.filter((a) => a.status === "passed").length,
        repeats: tasks.reduce((n, t) => n + Math.max(0, t.tries.length - 1), 0),
        errors: [...errors].sort((a, b) => b[1] - a[1]),
    };
}

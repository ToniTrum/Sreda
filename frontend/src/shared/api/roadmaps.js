import { list } from "../localLibrary";
import { loadTeam, update } from "../team";
function approvedBlocks() {
    return list().flatMap((m) => m.blocks.filter((b) => b.approved).map((b) => ({ ...b, source: m.title })));
}
export function catalog() {
    const { employees, roadmaps } = loadTeam();
    return {
        roadmaps,
        blocks: approvedBlocks(),
        positions: Array.from(new Set([...employees, ...roadmaps].map((x) => x.position))),
    };
}
export function saveRoute(draft, original) {
    const item = {
        ...draft,
        name: draft.name.trim(),
        position: draft.position.trim(),
    };
    if (!item.name || !item.position || !item.blocks.length)
        throw Error("Укажите название, должность и хотя бы один блок.");
    const ids = new Set(approvedBlocks().map((b) => b.id));
    if (item.blocks.some((id) => !ids.has(id)) ||
        new Set(item.blocks).size !== item.blocks.length)
        throw Error("Уберите недоступные или повторные блоки.");
    update((team) => {
        const index = team.roadmaps.findIndex((r) => r.id === item.id);
        if (JSON.stringify(team.roadmaps[index]) !== JSON.stringify(original))
            throw Error("Маршрут изменился. Обновите страницу.");
        if (index < 0)
            team.roadmaps.push(item);
        else
            team.roadmaps[index] = item;
    });
}

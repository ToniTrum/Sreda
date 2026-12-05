import { prepare } from './library';
const key = 'sreda.library.v1';
function validBlock(b) {
    return b && typeof b.id === 'string' && typeof b.excerpt === 'string'
        && typeof b.text === 'string' && typeof b.approved === 'boolean';
}
export function list() {
    const data = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (!Array.isArray(data) || !data.every(m => m && typeof m.id === 'string'
        && typeof m.title === 'string' && typeof m.source === 'string'
        && Array.isArray(m.blocks) && m.blocks.every(validBlock)))
        throw Error('Ошибка чтения библиотеки.');
    return data;
}
function save(items) {
    localStorage.setItem(key, JSON.stringify(items));
    return items;
}
export function add(title, source) {
    return save([prepare(title, source), ...list()]);
}
export function revise(previous, text, approved) {
    const items = list();
    const block = items.flatMap(m => m.blocks).find(b => b.id === previous.id);
    if (!block || block.approved || previous.text !== block.text)
        throw Error('Блок изменился. Обновите страницу.');
    if (!text.trim())
        throw Error('Введите текст блока.');
    Object.assign(block, { text, approved });
    return save(items);
}
export function insert(item) { return save([item, ...list()]); }
import { loadTeam } from './team';
export function replaceMaterial(previous, next) {
    const items = list();
    const index = items.findIndex(m => m.id === previous.id);
    if (JSON.stringify(items[index]) !== JSON.stringify(previous))
        throw Error('Материал изменился. Обновите страницу.');
    if (!next || next.blocks !== previous.blocks) {
        const ids = new Set(previous.blocks.map(b => b.id));
        const team = loadTeam();
        const route = team.roadmaps.find(r => r.blocks.some(id => ids.has(id)));
        if (route)
            throw Error('Блок используется в маршруте «' + route.name + '». Сначала уберите его из маршрута или создайте отдельный материал.');
        for (const p of team.employees) {
            const attempts = JSON.parse(localStorage.getItem('sreda.attempts.v1.' + p.id) ?? '[]');
            if (attempts.some((a) => ids.has(a.blockId)))
                throw Error('По блокам сохранены попытки сотрудников. Создайте отдельный материал для новой версии.');
        }
    }
    if (next)
        items[index] = next;
    else
        items.splice(index, 1);
    return save(items);
}

import { request } from "./client";
import { enc, users, blocks } from "./practice";
import { blockTitle } from "../library";
export const post = (path, json) => request(path, { method: "POST", json });
export const positions = () => request("positions");
export const materials = () => request("materials");
export const staff = () => request("users");
const prefix = (id) => "employees/" + enc(id);
export const portal = (id) => "/employee?employee=" + enc(id) + "#path";
export const roadmap = (id) => request(prefix(id) + "/roadmap");
export const assign = (id, position_id) => post(prefix(id) + "/assign-roadmap", { position_id });
export const template = (position, ids) => request("positions/" + enc(position) + "/roadmap", {
    method: "PUT",
    json: {
        items: ids.map((block_id, i) => ({
            block_id,
            order_index: i + 1,
            is_blocking: false,
        })),
    },
});
export const tickets = (id) => request("support-requests" + (id ? "?employee_id=" + enc(id) : ""));
export const summary = (id) => request(prefix(id) + "/report");
export const reports = async () => Promise.all((await users()).map((p) => summary(p.id)));
export function field(d, k) {
    const s = String(d.get(k) ?? "").trim();
    if (!s)
        throw Error("Заполните обязательные поля.");
    return s;
}
export async function importText(m, selected) {
    const approved = m.blocks.filter((b) => b.approved && (!selected || selected.includes(b.id)));
    if (!approved.length)
        throw Error("Нет утверждённых блоков.");
    const old = (await materials()).find((x) => x.id === m.id);
    if (old && (old.raw_text !== m.source || old.title !== m.title))
        throw Error("Конфликт версий материала.");
    if (!old)
        await post("materials", {
            id: m.id,
            title: m.title,
            raw_text: m.source,
            sections: m.blocks.map((b) => ({
                id: b.id,
                title: blockTitle(b.excerpt),
                text: b.excerpt,
            })),
        });
    const catalog = await blocks();
    for (const b of approved) {
        const existing = catalog.find((x) => x.id === b.id);
        if (existing && existing.theory_markdown !== b.text)
            throw Error("Конфликт версий блока.");
        if (!existing)
            await post("blocks", {
                id: b.id,
                title: blockTitle(b.text),
                module_title: m.title,
                block_type: "theory",
                theory_markdown: b.text,
                media_items: b.media_items ?? [],
                source_material_id: m.id,
                source_section: blockTitle(b.excerpt),
            });
    }
}

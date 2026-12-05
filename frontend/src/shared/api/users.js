import { request } from "./client";
export async function employees(signal) {
    const rows = await request("users?role=employee", { signal });
    if (!Array.isArray(rows) || !rows.every(r => r?.role === "employee" && typeof r.id === "string" && typeof r.full_name === "string"))
        throw Error("Неожиданный формат списка сотрудников.");
    return rows;
}

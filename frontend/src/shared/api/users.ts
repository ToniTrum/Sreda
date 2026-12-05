import {request} from "./client";
export type ServerEmployee={id:string,full_name:string,role:"employee"};
export async function employees(signal:AbortSignal):Promise<ServerEmployee[]>{
  const rows=await request<unknown>("users?role=employee",{signal});
  if(!Array.isArray(rows)||!rows.every(r=>r?.role==="employee"&&typeof r.id==="string"&&typeof r.full_name==="string"))throw Error("Неожиданный формат списка сотрудников.");
  return rows;
}

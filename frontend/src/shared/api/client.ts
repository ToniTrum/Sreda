import type {Block,Colleague,Department,Diagram,Roadmap,User} from '../types';
const base=import.meta.env.VITE_API_BASE||'/api/v1';
export async function api<T>(path:string,init?:RequestInit):Promise<T>{const response=await fetch(base+path,{...init,headers:{'Content-Type':'application/json',...init?.headers}});if(!response.ok){let detail='Ошибка запроса';try{detail=(await response.json()).detail||detail}catch{}throw new Error(detail)}return response.json()}
export const getEmployees=()=>api<User[]>('/users?role=employee');
export const getUsers=()=>api<User[]>('/users');
export const getUser=(id:string)=>api<User>('/users/'+encodeURIComponent(id));
export const getRoadmap=(id:string)=>api<Roadmap>('/employees/'+encodeURIComponent(id)+'/roadmap');
export const getBlock=(id:string)=>api<Block>('/blocks/'+encodeURIComponent(id));
export const getDepartments=()=>api<Department[]>('/company/departments');
export const getDiagram=()=>api<Diagram>('/company/diagram');
export const saveDiagram=(diagram:Pick<Diagram,'title'|'nodes'|'edges'>,key:string)=>api<Diagram>('/company/diagram',{method:'PUT',headers:{'X-Manager-Key':key},body:JSON.stringify(diagram)});
export const getColleagues=()=>api<Colleague[]>('/company/colleagues');
export const getMaterials=()=>api<{id:string;title:string;sections:{title:string;text:string}[]}[]>('/materials');
export const getAttempts=(id:string)=>api<Record<string,unknown>[]>('/employees/'+encodeURIComponent(id)+'/attempts');
export const getReport=(id:string)=>api<Record<string,unknown>>('/employees/'+encodeURIComponent(id)+'/report');
export const submitTask=(taskId:string,employeeId:string,userAnswer:Record<string,unknown>)=>api<Record<string,unknown>>('/tasks/'+encodeURIComponent(taskId)+'/submit',{method:'POST',body:JSON.stringify({employee_id:employeeId,user_answer:userAnswer})});
export const createSupport=(employeeId:string,question:string,blockId?:string)=>api<Record<string,unknown>>('/support-requests',{method:'POST',body:JSON.stringify({employee_id:employeeId,question,block_id:blockId||null})});
export const getSupport=(employeeId:string)=>api<Record<string,unknown>[]>('/support-requests?employee_id='+encodeURIComponent(employeeId));
export const track=(employeeId:string,event:string,metadata:Record<string,unknown>={})=>api('/company/events',{method:'POST',body:JSON.stringify({employee_id:employeeId,event,metadata})}).catch(()=>undefined);


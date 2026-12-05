// <<<<<<< front_worker
// import type {Block,Colleague,Department,Diagram,Roadmap,User} from '../types';
// const base=import.meta.env.VITE_API_BASE||'/api/v1';
// export async function api<T>(path:string,init?:RequestInit):Promise<T>{const response=await fetch(base+path,{...init,headers:{'Content-Type':'application/json',...init?.headers}});if(!response.ok){let detail='Ошибка запроса';try{detail=(await response.json()).detail||detail}catch{}throw new Error(detail)}return response.json()}
// export const getEmployees=()=>api<User[]>('/users?role=employee');
// export const getUsers=()=>api<User[]>('/users');
// export const getUser=(id:string)=>api<User>('/users/'+encodeURIComponent(id));
// export const getRoadmap=(id:string)=>api<Roadmap>('/employees/'+encodeURIComponent(id)+'/roadmap');
// export const getBlock=(id:string)=>api<Block>('/blocks/'+encodeURIComponent(id));
// export const getDepartments=()=>api<Department[]>('/company/departments');
// export const getDiagram=()=>api<Diagram>('/company/diagram');
// export const saveDiagram=(diagram:Pick<Diagram,'title'|'nodes'|'edges'>,key:string)=>api<Diagram>('/company/diagram',{method:'PUT',headers:{'X-Manager-Key':key},body:JSON.stringify(diagram)});
// export const getColleagues=()=>api<Colleague[]>('/company/colleagues');
// export const getMaterials=()=>api<{id:string;title:string;sections:{title:string;text:string}[]}[]>('/materials');
// export const getAttempts=(id:string)=>api<Record<string,unknown>[]>('/employees/'+encodeURIComponent(id)+'/attempts');
// export const getReport=(id:string)=>api<Record<string,unknown>>('/employees/'+encodeURIComponent(id)+'/report');
// export const submitTask=(taskId:string,employeeId:string,userAnswer:Record<string,unknown>)=>api<Record<string,unknown>>('/tasks/'+encodeURIComponent(taskId)+'/submit',{method:'POST',body:JSON.stringify({employee_id:employeeId,user_answer:userAnswer})});
// export const createSupport=(employeeId:string,question:string,blockId?:string)=>api<Record<string,unknown>>('/support-requests',{method:'POST',body:JSON.stringify({employee_id:employeeId,question,block_id:blockId||null})});
// export const getSupport=(employeeId:string)=>api<Record<string,unknown>[]>('/support-requests?employee_id='+encodeURIComponent(employeeId));
// export const track=(employeeId:string,event:string,metadata:Record<string,unknown>={})=>api('/company/events',{method:'POST',body:JSON.stringify({employee_id:employeeId,event,metadata})}).catch(()=>undefined);

// =======
export class ApiError extends Error {
  constructor(message: string, public status?: number) { super(message); }
}
type Options = Omit<RequestInit,"body"> & {json?:unknown};

export async function request<T>(path: string, {json,...options}:Options={}):Promise<T>{
  const headers=new Headers(options.headers);
  headers.set("Accept","application/json");
  if(json!==undefined) headers.set("Content-Type","application/json");
  const timeout=AbortSignal.timeout(15000);
  const signal=options.signal?AbortSignal.any([timeout,options.signal]):timeout;
  try {
    const response=await fetch("/api/v1/"+path.replace(/^\/+/, ""),{...options,headers,signal,body:json===undefined?undefined:JSON.stringify(json)});
    if(response.status===204)return undefined as T;
    const raw=await response.text();
    let data;
    try {data=JSON.parse(raw)} catch {
      if(response.ok)throw new ApiError("Сервер вернул некорректный JSON.",response.status);
    }
    if(!response.ok){
      const detail=data?.detail;
      const reason=typeof detail==="string"?detail:Array.isArray(detail)?detail.map(x=>x?.msg).filter(Boolean).join(", "):"";
      throw new ApiError((response.status>=500?"Сервис недоступен или произошла ошибка сервера.":reason||"Запрос отклонён.")+" (HTTP "+response.status+")",response.status);
    }
    return data as T;
  } catch(e){
    if(options.signal?.aborted||e instanceof ApiError)throw e;
    throw new ApiError(timeout.aborted?"Истекло время ожидания сервера.":"Не удалось подключиться к серверу.");
  }
}
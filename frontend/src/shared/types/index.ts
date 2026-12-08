export type User={id:string;full_name:string;role:string;position_id:string|null;mentor_id:string|null;readiness_verdict:string;contact_topics:string[]};
export type Step={step_id:number;block_id:string;module_title:string;block_title:string;block_type:string;order_index:number;status:string;is_blocking:boolean};
export type Roadmap={employee_id:string;total_steps:number;completed_steps:number;progress_percent:number;steps:Step[]};
export type Task={max_attempts?:number;id:string;task_type:string;question:string;payload:Record<string,unknown>};
export type Block={id:string;module_title:string;title:string;block_type:string;media_items?: import("../library").MediaItem[]; theory_markdown:string;source_material_id:string|null;source_section:string|null;tasks:Task[]};
export type Department={id:string;title:string;responsibility:string;level:string;color:string};
export type Diagram={id:string;title:string;nodes:{id:string;x:number;y:number}[];edges:{source:string;target:string;label:string}[]};
export type Colleague={id:string;full_name:string;role:string;position:string;department:string;responsibilities:string;contact_topics:string[];joined_at:string|null;can_help:string[];can_consult:string[]};

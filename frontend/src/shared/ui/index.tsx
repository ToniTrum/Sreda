import type {ReactNode} from 'react';
export function Heading({title,subtitle}:{title:string;subtitle?:string}){return <div className="heading"><h1>{title}</h1>{subtitle&&<p className="sub">{subtitle}</p>}</div>}
export function Card({title,children,className=''}:{title?:string;children:ReactNode;className?:string}){return <section className={'box '+className}>{title&&<h2>{title}</h2>}{children}</section>}
export function Empty({children}:{children:ReactNode}){return <div className="hint">{children}</div>}

export { Icon } from "./Icon";
export { BrandMark } from "./BrandMark";
export { Feedback } from "./Feedback";

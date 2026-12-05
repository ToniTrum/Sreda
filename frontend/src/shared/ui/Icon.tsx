import { ic } from "../art";

export function Icon({ name }: { name: string }) {
  return <span className="ui-icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ic(name) }} />;
}

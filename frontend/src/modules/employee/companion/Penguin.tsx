import { penguin } from "../../../shared/art";

type Pose = "idle" | "help" | "think" | "happy";

export function Penguin({ pose = "idle" }: { pose?: Pose }) {
  // The prototype supplies the SVG for each pose.
  return <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: penguin(pose) }} />;
}

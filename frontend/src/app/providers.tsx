import { createContext, useContext } from "react";
import type { User, Roadmap } from "../shared/types";
export type AppContext = {
  user: User;
  roadmap: Roadmap;
  refresh: () => Promise<void>;
};
export const Context = createContext<AppContext | null>(null);
export function useApp() {
  const value = useContext(Context);
  if (!value) throw new Error("App context unavailable");
  return value;
}

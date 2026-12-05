import { createContext, useContext } from "react";
export const Context = createContext(null);
export function useApp() {
    const value = useContext(Context);
    if (!value)
        throw new Error("App context unavailable");
    return value;
}

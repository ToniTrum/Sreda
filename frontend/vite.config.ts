import {defineConfig, loadEnv} from "vite";

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), "BACKEND_");
  const target = env.BACKEND_URL || "http://127.0.0.1:8000";
  return { server: { proxy: { "/api": target, "/uploads": target } } };
});
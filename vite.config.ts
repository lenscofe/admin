import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

const REQUIRED_ENV = ["VITE_API_URL", "VITE_WEB_URL"] as const;

export default defineConfig(({ command, mode }) => {
  // VITE_* values are compiled into the bundle: fail the build, not the browser, when one is missing.
  if (command === "build") {
    const env = loadEnv(mode, process.cwd(), "VITE_");
    const missing = REQUIRED_ENV.filter((name) => !URL.canParse(env[name] ?? ""));
    if (missing.length > 0) throw new Error(`Set ${missing.join(" and ")} to absolute URLs (see .env.example).`);
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    // The API only accepts browser requests from the admin origin it is configured with
    // (ADMIN_URL, http://localhost:5174 in development), so the port is fixed.
    server: { port: 5174, strictPort: true },
    preview: { port: 5174, strictPort: true },
    // Source maps stay out of production images unless asked for (SOURCEMAP=true).
    build: { target: "es2023", sourcemap: process.env.SOURCEMAP === "true" },
  };
});

import { defineConfig } from "vite";
const authMethods = new Set([
  "/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword",
  "/identitytoolkit.googleapis.com/v1/accounts:lookup",
  "/securetoken.googleapis.com/v1/token",
]);
function restrictAuth(server) {
  server.middlewares.use((req, res, next) => {
    const path = (req.url || "").split("?")[0];
    if (
      /^\/(identitytoolkit|securetoken)\.googleapis\.com\//.test(path) &&
      (!authMethods.has(path) ||
        req.method !== "POST" ||
        req.headers.authorization)
    ) {
      res.writeHead(403, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: { message: "ADMIN_ONLY_OPERATION" } }));
      return;
    }
    next();
  });
}
export default defineConfig({
  optimizeDeps: { include: ["jspdf", "react/jsx-dev-runtime"] },
  plugins: [
    {
      name: "cabinet-auth",
      configureServer: restrictAuth,
      configurePreviewServer: restrictAuth,
    },
  ],
  server: {
    host: "127.0.0.1",
    port: 3000,
    strictPort: true,
    fs: {
      deny: [
        ".env",
        ".env.*",
        "**/*.log",
        "**/.demo-state/**",
        "**/scripts/**",
        "**/tests/**",
        "**/.git/**",
        "**/*.{crt,pem}",
      ],
    },
    proxy: {
      "^/(identitytoolkit|securetoken)\\.googleapis\\.com/": {
        target: "http://127.0.0.1:9099",
        changeOrigin: true,
      },
    },
  },
});

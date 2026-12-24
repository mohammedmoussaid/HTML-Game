import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: '0.0.0.0',
    port: 5173,
    // Autorise les hôtes publics (tunnels trycloudflare.com, previews cloud…)
    allowedHosts: ['.trycloudflare.com', true],
  },
});

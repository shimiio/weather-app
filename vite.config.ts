import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Forward API calls to the ASP.NET Core proxy (npm run dev:api)
    proxy: {
      '/api': 'http://localhost:5080',
    },
  },
})

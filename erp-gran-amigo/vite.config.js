import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' => el build funciona en cualquier carpeta/subdominio de Hostinger
export default defineConfig({
  plugins: [react()],
  base: './',
})

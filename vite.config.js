import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { api } from './server/api.js'

export default defineConfig({ base: process.env.VITE_BASE_PATH || '/', plugins: [react(), tailwind(), api()] })

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// IMPORTANT : غيّروا "base" ليطابق اسم مستودع GitHub الخاص بكم
// مثال: إذا كان الرابط النهائي https://username.github.io/bilan-mashroe/
// فإن base يجب أن يكون '/bilan-mashroe/'
export default defineConfig({
  plugins: [react()],
  base: '/bilan-mashroe-moassassa/'
})

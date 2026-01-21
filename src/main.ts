import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { initializeDatabase, runMigrations } from './infrastructure/database'
import './style.css'

// Initialize database and run migrations
async function bootstrap() {
  console.log('[App] Initializing database...')
  try {
    await initializeDatabase()
    await runMigrations()
    console.log('[App] Database initialized successfully')
  } catch (error) {
    console.error('[App] Failed to initialize database:', error)
    alert('Failed to initialize database. Please check console for details.')
  }

  // Create and mount Vue app
  const app = createApp(App)

  app.use(createPinia())
  app.use(router)

  app.mount('#app')
}

bootstrap()

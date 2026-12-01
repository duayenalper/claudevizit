import {defineConfig,devices} from '@playwright/test'
import base from './playwright.config'
export default defineConfig({...base,projects:[{name:'desktop-firefox',use:{...devices['Desktop Firefox'],launchOptions:{}}}],grep:/yerel arşiv, düzenleme|R1-FINAL responsive|P11 offline Claude/})

import {defineConfig,devices} from '@playwright/test'
import base from './playwright.config'
export default defineConfig({...base,projects:[{name:'mobile-webkit',use:{...devices['iPhone 13'],browserName:'webkit',launchOptions:{}}}],grep:/yerel arşiv, düzenleme|R1-FINAL responsive|P11 offline Claude/})

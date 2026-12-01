import {defineConfig,devices} from '@playwright/test'
import base from './playwright.config'
export default defineConfig({...base,projects:[{name:'mobile-webkit',use:{...devices['iPhone 13'],browserName:'webkit',launchOptions:{}}}],grep:/yerel arşiv, düzenleme|R1-FINAL responsive|P11 offline Claude|P13 PNG JPEG conversion|P13 WebP conversion|P13 WebP preview fallback|P13 JPEG PNG conversion|P13 EXIF orientation|P13 offline tool entry|P14 local document session|P14 OCR uses local resources|P15|P16|P17|P18/})

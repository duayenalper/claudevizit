import {defineConfig} from '@playwright/test'
import base from './playwright.config'
export default defineConfig({...base,testMatch:['**/ocr-benchmark.ts','**/p10-challenge.ts'],projects:base.projects?.filter(p=>p.name==='desktop')})

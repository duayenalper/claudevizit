import {defineConfig} from '@playwright/test'
import base from './playwright.config'
export default defineConfig({...base,testMatch:'**/privacy-benchmark.ts',projects:base.projects?.filter(p=>p.name==='desktop')})

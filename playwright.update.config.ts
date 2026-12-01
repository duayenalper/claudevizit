import {defineConfig} from '@playwright/test'
import base from './playwright.config'
export default defineConfig({...base,webServer:undefined,testMatch:'**/p12-update.ts',projects:base.projects?.filter(p=>p.name==='desktop')})

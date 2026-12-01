import {defineConfig} from '@playwright/test'
import base from './playwright.config'
export default defineConfig({...base,testMatch:'**/p12-holdout.ts',projects:base.projects?.filter(p=>p.name==='desktop')})

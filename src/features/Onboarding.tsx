import type { Translate } from '../i18n'
export function existingInstall(){try{const state=localStorage.getItem('claudevizit-onboarding');if(state)return state==='done';if(localStorage.getItem('kartvizit-settings'))return true;localStorage.setItem('claudevizit-onboarding','pending');return false}catch{return true}}
export function finishOnboarding(){try{localStorage.setItem('claudevizit-onboarding','done')}catch{/* optional preference */}}
export function Onboarding({t,close,scan}:{t:Translate;close:()=>void;scan:()=>void}){
  return <section className="panel screen-flow archive-guide" aria-label={t('İlk kullanım','Getting started')}>
    <h2>{t('Kartvizitlerinizi dijital arşive dönüştürün','Turn business cards into a digital archive')}</h2>
    <ol><li>{t('Kamera veya galeriden fotoğraf seçin, tarayın ve bilgileri kontrol edin.','Choose a photo from camera or gallery, scan and review the details.')}</li><li>{t('Veriler cihazınızda kalır. İlk taramada OCR kaynakları hazırlanır; ardından çevrimdışı tarayabilirsiniz.','Data stays on your device. OCR resources are prepared on first scan; then scan offline.')}</li><li>{t('İsterseniz Safari paylaşım menüsünden veya Chrome menüsünden ana ekrana ekleyin.','Optionally add to Home Screen from Safari Share or Chrome menu.')}</li></ol>
    <div className="actions"><button className="primary" onClick={scan}>{t('Hemen Tara','Scan now')}</button><button onClick={close}>{t('Atla','Skip')}</button></div>
  </section>
}

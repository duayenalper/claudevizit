import { FileStack, ImageDown, ScanLine, ScanText } from 'lucide-react'
import type { Translate } from '../i18n'
import '../workspace-launch.css'

const shortcuts = [
  { id: 'target', tr: 'Fotoğrafı küçült', en: 'Reduce photo size', Icon: ImageDown },
  { id: 'pdf-create', tr: 'PDF oluştur', en: 'Create PDF', Icon: FileStack },
  { id: 'text-ocr', tr: 'Metin çıkar', en: 'Extract text', Icon: ScanText },
  { id: 'document', tr: 'Belge tara', en: 'Scan document', Icon: ScanLine },
] as const

export function WorkspaceLaunch({ t, open }: { t: Translate; open: (tool: string) => void }) {
  return (
    <section className="archive-launch" aria-labelledby="archive-launch-title">
      <div className="archive-launch-heading">
        <div>
          <h2 id="archive-launch-title">{t('Bugün ne yapmak istiyorsunuz?', 'What would you like to do today?')}</h2>
          <p>{t('Görsel, PDF, tarama ve profesyonel araçlar', 'Images, PDFs, scanning and professional tools')}</p>
        </div>
        <div className="actions">
          <button className="primary" onClick={() => open('tools')}>{t('Tüm araçlar', 'All tools')}</button>
          <button className="plain" onClick={() => open('home')}>{t('Ana sayfa', 'Home')}</button>
        </div>
      </div>
      <div className="archive-shortcuts" role="group" aria-label={t('Hızlı işlemler', 'Quick actions')}>
        {shortcuts.map(({ id, tr, en, Icon }) => (
          <button key={id} onClick={() => open(id)}>
            <Icon aria-hidden="true" />
            {t(tr, en)}
          </button>
        ))}
      </div>
    </section>
  )
}

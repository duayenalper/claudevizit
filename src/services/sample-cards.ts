import { newCard, type Card } from './cards'

/** Synthetic archive samples — created only on explicit user action; no real personal data. */
export function sampleArchiveCards(): Card[] {
  const stamp = (offsetMs: number) => new Date(Date.now() - offsetMs).toISOString()
  const base = (partial: Partial<Card> & Pick<Card, 'fullName' | 'firstName' | 'lastName'>): Card => ({
    ...newCard('manual'),
    ...partial,
    notes: partial.notes ?? 'Sentetik örnek kayıt — kişisel veri içermez.',
    tags: partial.tags ?? ['örnek'],
    scanEngine: 'manual',
  })
  return [
    base({
      fullName: 'Deniz Örnek',
      firstName: 'Deniz',
      lastName: 'Örnek',
      company: 'Example Studio',
      jobTitle: 'Tasarımcı',
      emailAddresses: ['demo@example.test'],
      phoneNumbers: [{ number: '+905550100001', kind: 'mobile' }],
      tags: ['örnek', 'tasarım'],
      isFavorite: true,
      createdAt: stamp(86_400_000),
      updatedAt: stamp(86_400_000),
    }),
    base({
      fullName: 'Ayşe Demo',
      firstName: 'Ayşe',
      lastName: 'Demo',
      company: 'Demo Yazılım',
      jobTitle: 'Ürün Yöneticisi',
      emailAddresses: ['product@example.test'],
      phoneNumbers: [{ number: '+905550100002', kind: 'work' }],
      tags: ['örnek', 'ürün'],
      createdAt: stamp(3_600_000),
      updatedAt: stamp(3_600_000),
    }),
    base({
      fullName: 'Can Sample',
      firstName: 'Can',
      lastName: 'Sample',
      company: 'Sample Labs',
      jobTitle: 'Geliştirici',
      emailAddresses: ['dev@example.test'],
      websites: ['https://example.test'],
      tags: ['örnek'],
      createdAt: stamp(600_000),
      updatedAt: stamp(600_000),
      sourceType: 'scan',
    }),
  ]
}

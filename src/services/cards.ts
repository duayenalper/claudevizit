import Dexie, { type Table } from 'dexie'
import type { Card } from './card-contract'
export * from './card-contract'

export const db = new Dexie('kartvizit')
db.version(1).stores({cards:'id, createdAt, company, isFavorite, *tags'})
db.version(2).stores({backupMeta:'id'})
db.version(3).stores({personalCards:'id'})
db.version(4).stores({networking:'id, kind, cardId, eventId, [kind+cardId]'})
db.version(5).stores({archiveTools:'id, kind'})
export const cards: Table<Card,string> = db.table('cards')

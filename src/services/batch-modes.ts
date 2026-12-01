export const batchModes=['batch-compress','batch-target','batch-resize','batch-convert','batch-clean','batch-watermark','batch-ocr','batch-pdf-text','batch-rename','batch-inspect','batch-pdf-clean'] as const
export type BatchMode=typeof batchModes[number]

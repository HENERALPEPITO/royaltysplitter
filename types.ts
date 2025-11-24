export interface RawCsvRow {
  [key: string]: string;
}

export interface ProcessedComposerData {
  composerName: string;
  filename: string;
  rows: RawCsvRow[];
  rowCount: number;
}

export interface ProcessingStats {
  totalRows: number;
  totalComposers: number;
  processingTimeMs: number;
}

export type AppState = 'IDLE' | 'PROCESSING' | 'COMPLETED';
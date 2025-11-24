import Papa from 'papaparse';
import { ProcessedComposerData, ProcessingStats, RawCsvRow } from '../types';

// The columns we strictly want to keep, based on the Python script
const KEEP_COLUMNS = [
  "Song Title",
  "Date",
  "ISWC",
  "Song Composer(s)",
  "Territory",
  "Exploitation Source Name",
  "Usage Count",
  "Gross Amount",
  "Administration Amount",
  "Amount"
];

const normalizeFilename = (name: string): string => {
  // Python: artist.lower().replace(" ", "") + "_royalties.csv"
  // JS replace with string only replaces first occurrence, need regex for global
  return name.toLowerCase().replace(/ /g, "") + "_royalties.csv";
};

export const processCsvFile = (file: File): Promise<{ data: ProcessedComposerData[], stats: ProcessingStats }> => {
  return new Promise((resolve, reject) => {
    const startTime = performance.now();
    
    Papa.parse<RawCsvRow>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const rows = results.data;
          const groupMap = new Map<string, RawCsvRow[]>();

          rows.forEach((row) => {
            // Group by Song Composer(s)
            // Use "Song Composer(s)" column from CSV
            const composer = row["Song Composer(s)"] ? row["Song Composer(s)"].trim() : "Unknown Composer";
            
            if (!groupMap.has(composer)) {
              groupMap.set(composer, []);
            }

            // Filter columns
            const filteredRow: RawCsvRow = {};
            KEEP_COLUMNS.forEach(col => {
              filteredRow[col] = row[col] || ""; // Handle missing cols gracefully
            });

            groupMap.get(composer)?.push(filteredRow);
          });

          // Convert Map to Array
          const processedData: ProcessedComposerData[] = Array.from(groupMap.entries()).map(([composerName, rows]) => {
            return {
              composerName,
              filename: normalizeFilename(composerName),
              rows,
              rowCount: rows.length
            };
          });

          // Sort alphabetically by composer for better UX
          processedData.sort((a, b) => a.composerName.localeCompare(b.composerName));

          const endTime = performance.now();
          
          resolve({
            data: processedData,
            stats: {
              totalRows: rows.length,
              totalComposers: processedData.length,
              processingTimeMs: Math.round(endTime - startTime)
            }
          });
        } catch (err) {
          reject(err);
        }
      },
      error: (error) => {
        reject(error);
      }
    });
  });
};

export const generateCsvContent = (rows: RawCsvRow[]): string => {
  // Python script used delimiter="\t" (Tab Separated) despite .csv extension
  return Papa.unparse(rows, {
    delimiter: "\t",
    header: true,
    columns: KEEP_COLUMNS 
  });
};
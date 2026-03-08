import { readFile } from 'xlsx';
import path from 'path';
import fs from 'fs';
import { VocabularyEntry } from '@/types/vocabulary';

export function readVocabularyExcel(): VocabularyEntry[] {
  // Try different possible file extensions
  const possibleFiles = ['u1.xlsm', 'u1.xlsx', 'vocabulary.xlsx', 'vocabulary.xlsm'];
  let filePath = '';
  
  for (const file of possibleFiles) {
    const testPath = path.join(process.cwd(), 'src', 'data', file);
    if (fs.existsSync(testPath)) {
      filePath = testPath;
      break;
    }
  }

  if (!filePath) {
    // If no Excel file found, return mock data for testing
    console.warn('No Excel file found. Using mock data for testing.');
    return [
      {
        words: 'hello, hi, hey',
        meaning: '안녕하세요'
      },
      {
        words: 'book, novel, text',
        meaning: '책'
      },
      {
        words: 'computer, PC, laptop',
        meaning: '컴퓨터'
      }
    ];
  }

  try {
    const workbook = readFile(filePath);
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    
    const entries: VocabularyEntry[] = [];
    let row = 2; // Starting from row 2 (assuming row 1 is header)
    
    while (worksheet[`B${row}`]) {
      const words = worksheet[`B${row}`]?.v;
      const meaning = worksheet[`C${row}`]?.v;
      
      if (words && meaning) {
        entries.push({
          words: words.toString(),
          meaning: meaning.toString(),
        });
      }
      row++;
    }
    
    return entries;
  } catch (error) {
    console.error('Error reading Excel file:', error);
    // Return mock data if there's an error
    return [
      {
        words: 'hello, hi, hey',
        meaning: '안녕하세요'
      },
      {
        words: 'book, novel, text',
        meaning: '책'
      },
      {
        words: 'computer, PC, laptop',
        meaning: '컴퓨터'
      }
    ];
  }
}

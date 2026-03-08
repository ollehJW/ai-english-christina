import { AnalysisData } from '@/types/analysis';

export const validateJsonData = (data: any): { isValid: boolean; error?: string } => {
  if (!data.matching || !Array.isArray(data.matching)) {
    return { isValid: false, error: 'matching 배열이 필요합니다' };
  }

  for (const item of data.matching) {
    // Required fields check
    if (!item.english || typeof item.english !== 'string') {
      return { isValid: false, error: '각 항목에 english 문자열이 필요합니다' };
    }

    if (!item.analysis || typeof item.analysis !== 'object') {
      return { isValid: false, error: '각 항목에 analysis 객체가 필요합니다' };
    }

    // Structure check
    if (!Array.isArray(item.analysis.structure)) {
      return { isValid: false, error: 'analysis.structure는 배열이어야 합니다' };
    }

    // Notable points check
    if (!Array.isArray(item.analysis.notablePoints)) {
      return { isValid: false, error: 'analysis.notablePoints는 배열이어야 합니다' };
    }
  }

  return { isValid: true };
};

export const isValidAnalysisData = (data: any): data is AnalysisData => {
  const { isValid } = validateJsonData(data);
  return isValid;
};

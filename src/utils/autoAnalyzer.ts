import { grammarFormulas } from "@/constants/grammarFormulas";

interface AnalysisResult {
  structure: Array<{ key: string; value: string }>;
  notablePoints: Array<string | { key: string; value: string }>;
}

// 기본적인 품사 패턴
const patterns = {
  subjects: ['i', 'you', 'he', 'she', 'it', 'we', 'they', 'this', 'that', 'what'],
  verbs: ['is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
          'do', 'does', 'did', 'can', 'could', 'will', 'would', 'shall', 'should',
          'may', 'might', 'must', 'ought', 'need', 'dare', 'used'],
  prepositions: ['in', 'on', 'at', 'to', 'for', 'with', 'by', 'from', 'of', 'about'],
  articles: ['a', 'an', 'the'],
};

export const analyzeStructure = (sentence: string): AnalysisResult => {
  const words = sentence.toLowerCase().split(' ');
  const result: AnalysisResult = {
    structure: [],
    notablePoints: []
  };

  // SVO 분석
  let foundSubject = false;
  let foundVerb = false;
  let lastVerbIndex = -1;

  words.forEach((word, index) => {
    // 관사(a, an, the) 처리
    if (patterns.articles.includes(word)) {
      result.structure.push({ key: words[index], value: 'M' });
      return;
    }

    // 주어 찾기
    if (!foundSubject && (patterns.subjects.includes(word) || 
        (index === 0 && !patterns.articles.includes(word) && !patterns.prepositions.includes(word)))) {
      result.structure.push({ key: words[index], value: 'S' });
      foundSubject = true;
      return;
    }

    // 동사 찾기
    if (!foundVerb && patterns.verbs.includes(word)) {
      result.structure.push({ key: words[index], value: 'V' });
      foundVerb = true;
      lastVerbIndex = index;
      return;
    }

    // 전치사구 처리
    if (patterns.prepositions.includes(word)) {
      result.structure.push({ key: words[index], value: 'M' });
      if (index + 1 < words.length) {
        result.structure.push({ key: words[index + 1], value: 'O' });
      }
      return;
    }

    // 목적어 처리 (동사 다음에 나오는 명사구)
    if (foundVerb && index > lastVerbIndex && !patterns.prepositions.includes(word)) {
      result.structure.push({ key: words[index], value: 'O' });
    }
  });

  // 문법 공식 매칭
  const sentenceLower = sentence.toLowerCase();
  grammarFormulas.forEach(formula => {
    const patternWords = formula.toLowerCase().split(' ');
    if (patternWords.some(pattern => {
      // 패턴에서 괄호 제거
      const cleanPattern = pattern.replace(/[()]/g, '');
      return sentenceLower.includes(cleanPattern);
    })) {
      result.notablePoints.push(formula);
    }
  });

  // 시제 분석
  if (words.some(word => word.endsWith('ing'))) {
    result.notablePoints.push('진행형');
  }
  if (words.some(word => word.endsWith('ed'))) {
    result.notablePoints.push('과거형');
  }
  if (words.includes('will')) {
    result.notablePoints.push('미래시제');
  }

  return result;
};

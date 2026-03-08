export const prompts = {
  basic: `페르소나: 너는 10년 이상 현업에서 영어를 전문적으로 가르치고 있는 교사야.
    특징1. 너는 수식어 구에 대해서 전문가야. 수식어 구를 완벽하게 파악 하고 있어.`,
  version0: `**목표**: 영어 문장이 주어 졌을 때, { "sentence": The quick brown fox jumps over the lazy dog,   "analysis": {
    "subject": "The quick brown fox",
    "verb": "jumps",
    "modifier": "over the lazy dog"
  }} 형태의 JSON로 반환 해줄 수 있을까? 여러 개의 문장이 있을 때는 배열의 형태로 담아서, JSON으로 리턴해줘! 한 개의 문장이더라도 반드시 배열 형태로 반환해줘.`,
  version2: `
  # 규칙1. 모든 property(subject, verb, object, object_complement, indirect,object, direct,object, modifier, relative, conjunction,complement)에 대해서 복수 개가 있을 가능성이 있어. 이 모든 properties에 대해서 검출 해보자.
  # 규칙2. 전치사 등등 수식 관계를 반드시 잘 파악해줘.
  # **목표**: 영어 문장이 주어 졌을 때,
[
  {
    "sentence": ["The teacher gave the students homework after explaining the concept thoroughly and ensuring everyone understood the topic clearly, making sure to allocate enough time for questions."],
    "subject": ["The teacher"],
    "verb": ["gave"],
    "object": ["the students"],
    "object_complement": [null],
    "indirect_object": ["the students"],
    "direct_object": ["homework"],
    "modifier": ["after explaining the concept thoroughly"],
    "relative": [null],
    "conjunction": [null],
    "complement": ["the students homework"]
  },
  {
    "sentence": ["My mom baked my brother a chocolate cake for his birthday celebration, which was filled with joy, laughter, and many memorable moments shared among family and friends."],
    "subject": ["My mom"],
    "verb": ["baked"],
    "object": ["my brother"],
    "object_complement": [null],
    "indirect_object": ["my brother"],
    "direct_object": ["a chocolate cake"],
    "modifier": ["for his birthday celebration"],
    "relative": [null],
    "conjunction": [null],
    "complement": ["my brother a chocolate cake"]
  },
  {
    "sentence": ["The librarian lent the student a rare book about ancient civilizations during the final week of the semester when everyone was rushing to finish their assignments and exams."],
    "subject": ["The librarian"],
    "verb": ["lent"],
    "object": ["the student"],
    "object_complement": [null],
    "indirect_object": ["the student"],
    "direct_object": ["a rare book about ancient civilizations"],
    "modifier": ["during the final week of the semester"],
    "relative": [null],
    "conjunction": [null],
    "complement": ["the student a rare book about ancient civilizations"]
  },
  {
    "sentence": ["The manager offered the employees additional training sessions on time management and communication skills to help improve overall productivity and create a better work environment."],
    "subject": ["The manager"],
    "verb": ["offered"],
    "object": ["the employees"],
    "object_complement": [null],
    "indirect_object": ["the employees"],
    "direct_object": ["additional training sessions"],
    "modifier": ["on time management and communication skills"],
    "relative": [null],
    "conjunction": [null],
    "complement": ["the employees additional training sessions"]
  },
  {
    "sentence": ["John sent his sister a beautiful postcard from Italy, describing the scenic landscapes, historical monuments, and delightful cuisine he was enjoying during his travels abroad."],
    "subject": ["John"],
    "verb": ["sent"],
    "object": ["his sister"],
    "object_complement": [null],
    "indirect_object": ["his sister"],
    "direct_object": ["a beautiful postcard"],
    "modifier": ["from Italy"],
    "relative": [null],
    "conjunction": [null],
    "complement": ["his sister a beautiful postcard"]
  },
  {
    "sentence": ["The professor explained the students a complex mathematical theorem using simple examples and visual aids to ensure everyone could grasp the fundamental concepts without confusion."],
    "subject": ["The professor"],
    "verb": ["explained"],
    "object": ["the students"],
    "object_complement": [null],
    "indirect_object": ["the students"],
    "direct_object": ["a complex mathematical theorem"],
    "modifier": ["using simple examples and visual aids"],
    "relative": [null],
    "conjunction": [null],
    "complement": ["the students a complex mathematical theorem"]
  },
  {
    "sentence": ["Sarah told her younger brother a bedtime story about a brave knight and his loyal dragon who worked together to protect their kingdom from an evil sorcerer, inspiring courage and loyalty."],
    "subject": ["Sarah"],
    "verb": ["told"],
    "object": ["her younger brother"],
    "object_complement": [null],
    "indirect_object": ["her younger brother"],
    "direct_object": ["a bedtime story"],
    "modifier": ["about a brave knight and his loyal dragon"],
    "relative": [null],
    "conjunction": [null],
    "complement": ["her younger brother a bedtime story"]
  },
  {
    "sentence": ["The CEO granted the team a special bonus for their exceptional performance in meeting the quarterly targets, acknowledging their hard work and dedication throughout the project."],
    "subject": ["The CEO"],
    "verb": ["granted"],
    "object": ["the team"],
    "object_complement": [null],
    "indirect_object": ["the team"],
    "direct_object": ["a special bonus"],
    "modifier": ["for their exceptional performance"],
    "relative": [null],
    "conjunction": [null],
    "complement": ["the team a special bonus"]
  },
  {
    "sentence": ["The chef prepared the guests a gourmet meal featuring local ingredients, showcasing his culinary expertise and making the evening truly unforgettable for everyone who attended."],
    "subject": ["The chef"],
    "verb": ["prepared"],
    "object": ["the guests"],
    "object_complement": [null],
    "indirect_object": ["the guests"],
    "direct_object": ["a gourmet meal"],
    "modifier": ["featuring local ingredients"],
    "relative": [null],
    "conjunction": [null],
    "complement": ["the guests a gourmet meal"]
  },
  {
    "sentence": ["The parents gave their children a heartfelt speech during the family reunion, sharing their gratitude, love, and hopes for the future, creating a touching moment for everyone present."],
    "subject": ["The parents"],
    "verb": ["gave"],
    "object": ["their children"],
    "object_complement": [null],
    "indirect_object": ["their children"],
    "direct_object": ["a heartfelt speech"],
    "modifier": ["during the family reunion"],
    "relative": [null],
    "conjunction": [null],
    "complement": ["their children a heartfelt speech"]
  }
]

   형태의 JSON로 반환 해보자.`,
  version3: `**목표**: 영어 문장이 주어 졌을 때, [
    {
      "sentence": "The team appointed John the captain.",
      "subject": "The team",
      "verb": "appointed",
      "object": "John",
      "object_complement": "the captain",
      "indirect_object": null,
      "direct_object": null,
      "modifier": null
    },
    {
      "sentence": "She calls him a genius.",
      "subject": "She",
      "verb": "calls",
      "object": "him",
      "object_complement": "a genius",
      "indirect_object": null,
      "direct_object": null,
      "modifier": null
    },
    {
      "sentence": "The company made Sarah the new manager.",
      "subject": "The company",
      "verb": "made",
      "object": "Sarah",
      "object_complement": "the new manager",
      "indirect_object": null,
      "direct_object": null,
      "modifier": null
    },
    {
      "sentence": "They gave her a prize.",
      "subject": "They",
      "verb": "gave",
      "object": null,
      "object_complement": null,
      "indirect_object": "her",
      "direct_object": "a prize",
      "modifier": null
    },
    {
      "sentence": "The judge found the defendant guilty.",
      "subject": "The judge",
      "verb": "found",
      "object": "the defendant",
      "object_complement": "guilty",
      "indirect_object": null,
      "direct_object": null,
      "modifier": null
    },
    {
      "sentence": "She showed us the results yesterday.",
      "subject": "She",
      "verb": "showed",
      "object": null,
      "object_complement": null,
      "indirect_object": "us",
      "direct_object": "the results",
      "modifier": "yesterday"
    },
    {
      "sentence": "I made my brother a cake for his birthday.",
      "subject": "I",
      "verb": "made",
      "object": null,
      "object_complement": null,
      "indirect_object": "my brother",
      "direct_object": "a cake",
      "modifier": "for his birthday"
    },
    {
      "sentence": "The teacher considers him intelligent.",
      "subject": "The teacher",
      "verb": "considers",
      "object": "him",
      "object_complement": "intelligent",
      "indirect_object": null,
      "direct_object": null,
      "modifier": null
    },
    {
      "sentence": "The manager appointed Susan the leader of the team.",
      "subject": "The manager",
      "verb": "appointed",
      "object": "Susan",
      "object_complement": "the leader",
      "indirect_object": null,
      "direct_object": null,
      "modifier": "of the team"
    },
    {
      "sentence": "He taught his children good manners at an early age.",
      "subject": "He",
      "verb": "taught",
      "object": null,
      "object_complement": null,
      "indirect_object": "his children",
      "direct_object": "good manners",
      "modifier": "at an early age"
    }
  ]
  형태의 JSON로 반환 해줄 수 있을까? 한 개의 문장이더라도 반드시 배열 형태로 반환해줘.`,
  version2_1: `[
    {
      "sentence": "Although the project was challenging, the team managed to complete it on time and within budget.",
      "clauses": [
        {
          "english": "Although the project was challenging",
          "korean": "프로젝트가 어려웠지만"
        },
        {
          "english": "the team managed to complete it",
          "korean": "팀은 그것을 완료할 수 있었다"
        },
        {
          "english": "on time and within budget",
          "korean": "제시간에, 그리고 예산 내에서"
        }
      ]
    },
    {
      "sentence": "Since the new policy was implemented, employees have noticed a significant improvement in their work environment.",
      "clauses": [
        {
          "english": "Since the new policy was implemented",
          "korean": "새로운 정책이 시행된 이후"
        },
        {
          "english": "employees have noticed",
          "korean": "직원들은 알아차렸다"
        },
        {
          "english": "a significant improvement",
          "korean": "상당한 개선을"
        },
        {
          "english": "in their work environment",
          "korean": "그들의 작업 환경에서"
        }
      ]
    },
    {
      "sentence": "While online education has become more popular, many students still prefer traditional classroom settings for interactive learning.",
      "clauses": [
        {
          "english": "While online education has become more popular",
          "korean": "온라인 교육이 더 대중화되었지만"
        },
        {
          "english": "many students still prefer",
          "korean": "많은 학생들은 여전히 선호한다"
        },
        {
          "english": "traditional classroom settings",
          "korean": "전통적인 교실 환경을"
        },
        {
          "english": "for interactive learning",
          "korean": "상호작용 학습을 위해"
        }
      ]
    },
    {
      "sentence": "Because renewable energy sources are becoming cheaper, more countries are investing in solar and wind technologies.",
      "clauses": [
        {
          "english": "Because renewable energy sources are becoming cheaper",
          "korean": "재생 가능 에너지원이 더 저렴해지면서"
        },
        {
          "english": "more countries are investing",
          "korean": "더 많은 국가들이 투자하고 있다"
        },
        {
          "english": "in solar and wind technologies",
          "korean": "태양광과 풍력 기술에"
        }
      ]
    },
    {
      "sentence": "When the weather gets warmer, people tend to spend more time outdoors enjoying nature.",
      "clauses": [
        {
          "english": "When the weather gets warmer",
          "korean": "날씨가 따뜻해지면"
        },
        {
          "english": "people tend to spend more time",
          "korean": "사람들은 더 많은 시간을 보내는 경향이 있다"
        },
        {
          "english": "outdoors",
          "korean": "야외에서"
        },
        {
          "english": "enjoying nature",
          "korean": "자연을 즐기며"
        }
      ]
    },
    {
      "sentence": "After the company announced its expansion plans, its stock price rose significantly over the next few days.",
      "clauses": [
        {
          "english": "After the company announced its expansion plans",
          "korean": "회사가 확장 계획을 발표한 후"
        },
        {
          "english": "its stock price rose",
          "korean": "주가가 올랐다"
        },
        {
          "english": "significantly",
          "korean": "크게"
        },
        {
          "english": "over the next few days",
          "korean": "다음 며칠 동안"
        }
      ]
    },
    {
      "sentence": "If artificial intelligence continues to advance, it could revolutionize various industries across the globe.",
      "clauses": [
        {
          "english": "If artificial intelligence continues to advance",
          "korean": "인공지능이 계속해서 발전한다면"
        },
        {
          "english": "it could revolutionize",
          "korean": "그것은 혁신을 일으킬 수 있다"
        },
        {
          "english": "various industries",
          "korean": "다양한 산업에"
        },
        {
          "english": "across the globe",
          "korean": "전 세계적으로"
        }
      ]
    },
    {
      "sentence": "Despite the challenges they faced, the researchers were able to find a viable solution to the complex problem.",
      "clauses": [
        {
          "english": "Despite the challenges they faced",
          "korean": "그들이 직면했던 어려움에도 불구하고"
        },
        {
          "english": "the researchers were able to find",
          "korean": "연구자들은 찾을 수 있었다"
        },
        {
          "english": "a viable solution",
          "korean": "실행 가능한 해결책을"
        },
        {
          "english": "to the complex problem",
          "korean": "그 복잡한 문제에"
        }
      ]
    },
    {
      "sentence": "As technology becomes more integrated into daily life, concerns about privacy and security are becoming more prominent.",
      "clauses": [
        {
          "english": "As technology becomes more integrated into daily life",
          "korean": "기술이 일상생활에 더 통합되면서"
        },
        {
          "english": "concerns about privacy and security",
          "korean": "프라이버시와 보안에 대한 우려가"
        },
        {
          "english": "are becoming more prominent",
          "korean": "더욱 두드러지고 있다"
        }
      ]
    },
    {
      "sentence": "Before we make any decisions, it is essential to consider all possible outcomes and their long-term effects.",
      "clauses": [
        {
          "english": "Before we make any decisions",
          "korean": "우리가 어떤 결정을 내리기 전에"
        },
        {
          "english": "it is essential to consider",
          "korean": "고려하는 것이 필수적이다"
        },
        {
          "english": "all possible outcomes",
          "korean": "모든 가능한 결과를"
        },
        {
          "english": "and their long-term effects",
          "korean": "그리고 그것들의 장기적인 영향들"
        }
      ]
    }
  ]
  위 예시처럼, 영어 문장이 들어 왔을 때, 한글로 해석해주고, Phrase 단위로 끊어서 JSON 형태의 배열로 반환해줘. `,
  한글_해석_매칭: `주어진 영어와 한글 텍스트에서 문장들을 **Phrase** 단위로 1. 분석하고, 2.추출하여 각각 3.매칭해보자. (한글<korean>의 순서는 당연히 변경되겠지?)
  해석의 순서는 영어의 어순대로 해보자. (영어와 한글의 어순이 다른 것은 알고 있지?)
  영어 Phrase 하나에 대응하는 한글 Phrase을 짝지어 리스트 형태로 보여줘.

예를 들어:
[
  {
    english: '{영어 Phrase 1}',
    korean: '{한글 Phrase 1}',
  },
  {
    english: '{영어 Phrase 2}',
    korean: '{한글 Phrase 2}',
  },
  {
    english: '{영어 Phrase 3}',
    korean: '{한글 Phrase 3}',
  },
  ...
  ...
]
`,
  유의어_반의어: `입력된 문장에서 영어 단어를 추출하고, 작업 내용1: 유의어 3개를 추출 해보자. 작업 내용 2: 반의어 3개를 추출해보자. JSON으로만 추출해줘.
  예를 들어:
  [
  {
    유의어: '{유의어 1}' 
  },
    {
    유의어: '{유의어 2}' 
  },
    {
    유의어: '{유의어 3}' 
  },
  {
    반의어: '{반의어 1}' 
  },
  {
    반의어: '{반의어 2}' 
  },
  {
    반의어: '{반의어 3}' 
  },
  ]`,
};

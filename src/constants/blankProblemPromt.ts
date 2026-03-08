export const blankProblemPrompt = `

과업8: "[빈칸]"에 들어갈 말로 가장 적절한 것은?
아래 예시5와 동일한 형태로 아래의 주의사항 7개를 유념해서 만들어줘.
주의사항1. 발문을 예시와 동일하게 할것.
주의사항2. 빈칸은 위의 지문 대괄호 안에 있는 부분으로 출제해줘.
주의사항3. 선택지는 5개. 정답 1개. 오답 4개
주의사항4. 선택지의 길이와 난이도는 예시와 동일하게 할 것.
주의사항5. 선택지 ①~⑤ 내용 배치 순서는 지문 내용의 배치 순서와 동일한 순서로 제시해줘.
주의사항6. 정답 선지는 패러프레이징해서 제시해줘.
주의사항7. 오답 선지는 아래 예시의 오답 선지 출제 원리와 동일한 원리를 활영해서 만들어줘.
주의사항8. 선택지는 반드시 영어로 작성해주세요.

예시5
다음 빈칸에 들어갈 말로 가장 적절한 것은? (3점)
In school, there’s one curriculum, one right way to study science, and one right formula that
spits out the correct answer on a standardized test. Textbooks with grand titles like The
Principles of Physics magically reveal “the principles” in three hundred pages. An authority
figure then steps up to the lectern to feed us “the truth.” As theoretical physicist David Gross
explained in his Nobel lecture, textbooks often overlook the many alternate paths people
explored, the many misleading hints they pursued, and the various misunderstandings they
had. We learn about Newton’s “laws” — as if they arrived by a grand divine visitation or a
stroke of genius — but not the years he spent exploring, revising, and changing them. The
laws that Newton failed to establish — most notably his experiments in alchemy, which
attempted, and spectacularly failed, to turn lead into gold — don’t make the cut as part of
the one-dimensional story told in physics classrooms. [빈칸]

① Instead, textbooks should include alternative dimensional stories of scientists so that
students can learn their great and successful ideas rather than trials and errors.
② Rather, our educational system transforms the life stories of these scientists, altering them
from their true complexity to a simplified and idealized version.
③ On the contrary, school curriculum should allow students to summarize the complicated
stories of scientists in textbooks and understand accordingly.
④ Alternatively, our schooling system influences the life of these scientists, transiting them
from their original condition to a better one.
⑤ Conversely, our educational system distorts the biographies of scientists, making them
from golden narratives to leaden ones.


# 지시 사항
너가 이 프롬프트에서 수행 해야 할 과업이 몇개 인지 알려 주고, 과업의 결과물에 대해서는 JSON으로 알려줘.
반드시 인식한 과업에 대해서 전부 수행 해야해. 만약에 수행할 수 없으면, 수행 할 수 없다고 마킹 하고, 이유도 알려줘.

그리고, 여기에 있는 것은 전부 예시야. 다음에 들어 올 영어 문장을 가지고 인식된 과업을 수행 해야해.
준비가 되면 { isReady: true or false, reason: <if reason is false> }으로 응답.

# 출력 예시
json
{
  "tasks": [
    {
      "taskName": "과업8",
      "type": "빈칸 채우기",
      "question": "다음 빈칸에 들어갈 말로 가장 적절한 것은? (3점)",
      "textWithBlank": "Boredom in reaction to an unchanging environment turns down the level of neural excitation so that new stimuli (like our ancestor's hypothetical puma threat) stand out more. It's the neural equivalent of [빈칸].",
      "options": [
        "① turning down noise to focus on specific sounds",
        "② increasing the alertness of the brain to every stimulus",
        "③ conserving energy to survive environmental challenges",
        "④ ignoring immediate threats to adapt to changes",
        "⑤ being more reactive to familiar surroundings"
      ],
      "answer": "① turning down noise to focus on specific sounds"
    }
  ]
`;

"use client";

import React, { useState, useEffect } from "react";

/** 과업 정보 인터페이스 */
interface Task {
  taskName: string;
  output?: string[];
}

/** 원본 문장에서의 단어 (한 줄에 여러 단어) */
interface WordData {
  text: string;
}

/** 하위 그룹(SubGroup) 정보 */
interface SubGroup {
  subGroupId: number;
  indices: number[]; // group.currentTexts 내 인덱스 목록
  displayOrder: number[]; // 서브 그룹 내부 단어 순서
  confirmed: boolean; // 하위 그룹 확정 여부
}

/** 그룹(Group) 정보 */
interface Group {
  id: number;
  indices: number[]; // 원본 전체 단어(전역 인덱스) 목록
  confirmed: boolean; // 그룹 확정 여부
  editCount: number; // 어형 변형 횟수
  addedWordCount: number; // 단어 추가/삭제 횟수
  originalTexts: string[]; // 그룹 생성 시점 원본 단어
  currentTexts: string[]; // 현재 편집된 단어들
  displayOrder: number[]; // 그룹 전체 단어 순서(스크램블용)
  subGroups: SubGroup[]; // 하위 그룹 목록
  selectedForSubGroup: boolean[]; // 체크박스
}

function SubGroupItem({
  group,
  subGroup,
  onChangeText,
  onSoftDeleteWord,
  onRemoveFromSubGroup,
  onMergeWithNext, // 추가: 다음 서브그룹과 병합하는 핸들러
}: {
  group: Group;
  subGroup: SubGroup;
  onChangeText: (localIndex: number, newValue: string) => void;
  onSoftDeleteWord: (localIndex: number) => void;
  onRemoveFromSubGroup: (localIndex: number) => void;
  onMergeWithNext: () => void;
}) {
  const disabled = false;

  return (
    <div className="ml-4 mt-1">
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm font-medium"></span>
        {subGroup.subGroupId < group.subGroups.length - 1 && (
          <button
            onClick={onMergeWithNext}
            className="px-2 py-1 text-xs bg-blue-100 hover:bg-blue-200 rounded"
          >
            합침 (서브그룹 병합)
          </button>
        )}
      </div>
      {subGroup.displayOrder.map((orderIdx, i) => {
        const localIndex = subGroup.indices[orderIdx];
        const textValue = group.currentTexts[localIndex];
        return (
          <div key={i} className="flex items-center gap-2 mb-1">
            <input
              type="text"
              value={textValue}
              onChange={(e) => onChangeText(localIndex, e.target.value)}
              className="px-2 py-1 border rounded text-sm flex-1"
              disabled={disabled}
            />
            <button
              onClick={() => onSoftDeleteWord(localIndex)}
              className="px-2 py-1 text-xs bg-gray-200 hover:bg-gray-300 rounded"
            >
              소프트 삭제 (단어 추가)
            </button>
            <button
              onClick={() => onRemoveFromSubGroup(localIndex)}
              className="px-2 py-1 text-xs bg-red-100 hover:bg-red-200 rounded"
            >
              서브그룹 해제 (문제 제거)
            </button>
          </div>
        );
      })}
    </div>
  );
}

/** 메인 컴포넌트 */
const Task3Component: React.FC<{ task: Task }> = ({ task }) => {
  const { taskName, output } = task;

  /********************************************************
   * 1) 원본 문장
   ********************************************************/
  const [lines, setLines] = useState<WordData[][]>(() => {
    if (!output) return [];
    // 원본 데이터를 그대로 저장 (모든 단어 포함)
    return output.map((line) => line.split(" ").map((text) => ({ text })));
  });
  const allWords = lines.flat();
  const getGlobalIndex = (lineIdx: number, wordIdx: number) => {
    return (
      lines.slice(0, lineIdx).reduce((acc, ln) => acc + ln.length, 0) + wordIdx
    );
  };

  /********************************************************
   * 2) 그룹 / 하위 그룹
   ********************************************************/
  const [groups, setGroups] = useState<Group[]>([]);
  const [nextGroupId, setNextGroupId] = useState(1);
  const [nextSubGroupId, setNextSubGroupId] = useState(1);

  /********************************************************
   * 3) 계산
   ********************************************************/
  const calculateEditCount = (current: string[], original: string[]) => {
    return current.reduce((count, txt, i) => {
      if (txt === "") return count;
      return txt !== original[i] ? count + 1 : count;
    }, 0);
  };
  const calculateAddedWordCount = (current: string[], original: string[]) => {
    return original.reduce((cnt, txt, i) => {
      if (txt !== "" && current[i] === "") return cnt + 1;
      return cnt;
    }, 0);
  };

  /********************************************************
   * 4) 한 줄 전체 편집
   ********************************************************/
  const [editingLine, setEditingLine] = useState<{
    lineIdx: number;
    value: string;
  } | null>(null);

  const handleLineDoubleClick = (lineIdx: number) => {
    const lineText = lines[lineIdx].map((w) => w.text).join(" ");
    setEditingLine({ lineIdx, value: lineText });
  };
  const handleLineInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!editingLine) return;
    setEditingLine({ ...editingLine, value: e.target.value });
  };
  const confirmLineEdit = () => {
    if (!editingLine) return;
    const { lineIdx, value } = editingLine;
    const splitted = value.split(" ").map((t) => ({ text: t }));
    const newLines = [...lines];
    newLines[lineIdx] = splitted;
    setLines(newLines);
    setEditingLine(null);
  };
  const handleLineKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      confirmLineEdit();
    }
  };

  /********************************************************
   * 5) 그룹 편집 로직
   ********************************************************/
  const handleWordSoftDelete = (groupId: number, localIndex: number) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id === groupId) {
          const newCurrent = [...g.currentTexts];
          newCurrent[localIndex] = "";
          return {
            ...g,
            currentTexts: newCurrent,
            editCount: calculateEditCount(newCurrent, g.originalTexts),
            addedWordCount: calculateAddedWordCount(
              newCurrent,
              g.originalTexts
            ),
          };
        }
        return g;
      })
    );
  };

  const handleSubGroupWordSoftDelete = (
    groupId: number,
    localIndex: number
  ) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id === groupId) {
          const newCurrent = [...g.currentTexts];
          newCurrent[localIndex] = "";
          return {
            ...g,
            currentTexts: newCurrent,
            editCount: calculateEditCount(newCurrent, g.originalTexts),
            addedWordCount: calculateAddedWordCount(
              newCurrent,
              g.originalTexts
            ),
          };
        }
        return g;
      })
    );
  };

  const handleWordRemove = (groupId: number, localIndex: number) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;

        const newOriginal = [...g.originalTexts];
        const newCurrent = [...g.currentTexts];
        const newSelected = [...g.selectedForSubGroup];
        const newIndices = [...g.indices];

        newOriginal.splice(localIndex, 1);
        newCurrent.splice(localIndex, 1);
        newSelected.splice(localIndex, 1);
        newIndices.splice(localIndex, 1);

        const newDisp: number[] = [];
        for (const d of g.displayOrder) {
          if (d === localIndex) {
            // skip
          } else if (d > localIndex) {
            newDisp.push(d - 1);
          } else {
            newDisp.push(d);
          }
        }

        const newSubs = g.subGroups
          .map((sg) => {
            const filtered = sg.indices
              .filter((idx) => idx !== localIndex)
              .map((idx) => (idx > localIndex ? idx - 1 : idx));
            return {
              ...sg,
              indices: filtered,
              displayOrder: filtered.map((_, i) => i),
            };
          })
          .filter((sg) => sg.indices.length > 0);

        const updated = {
          ...g,
          indices: newIndices,
          originalTexts: newOriginal,
          currentTexts: newCurrent,
          selectedForSubGroup: newSelected,
          displayOrder: newDisp,
          subGroups: newSubs,
        };
        return {
          ...updated,
          editCount: calculateEditCount(
            updated.currentTexts,
            updated.originalTexts
          ),
          addedWordCount: calculateAddedWordCount(
            updated.currentTexts,
            updated.originalTexts
          ),
        };
      })
    );
  };

  const handleWordEdit = (
    groupId: number,
    localIndex: number,
    newValue: string
  ) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id === groupId) {
          const newCurrent = [...g.currentTexts];
          newCurrent[localIndex] = newValue;
          return {
            ...g,
            currentTexts: newCurrent,
            editCount: calculateEditCount(newCurrent, g.originalTexts),
            addedWordCount: calculateAddedWordCount(
              newCurrent,
              g.originalTexts
            ),
          };
        }
        return g;
      })
    );
  };

  const handleWordClick = (
    e: React.MouseEvent<HTMLSpanElement>,
    lineIdx: number,
    wordIdx: number
  ) => {
    if (!e.ctrlKey && !e.metaKey) return;

    const globalIndex = getGlobalIndex(lineIdx, wordIdx);

    let targetGroup = groups.find((gr) => !gr.confirmed);
    if (!targetGroup) {
      const newGroup: Group = {
        id: nextGroupId,
        confirmed: false,
        editCount: 0,
        addedWordCount: 0,
        indices: [globalIndex],
        originalTexts: [allWords[globalIndex].text],
        currentTexts: [allWords[globalIndex].text.toLowerCase()],
        displayOrder: [0],
        subGroups: [
          {
            subGroupId: 0,
            indices: [0],
            displayOrder: [0],
            confirmed: false,
          },
        ],
        selectedForSubGroup: [false],
      };
      setGroups((prev) => [...prev, newGroup]);
      setNextGroupId((x) => x + 1);
      targetGroup = newGroup;
    } else {
      if (!targetGroup.indices.includes(globalIndex)) {
        const newIndices = [...targetGroup.indices, globalIndex];
        const newWord = allWords[globalIndex].text;
        const newOrig = [...targetGroup.originalTexts, newWord];
        const newCurr = [...targetGroup.currentTexts, newWord.toLowerCase()];
        const newSel = [...targetGroup.selectedForSubGroup, false];
        const newLocalIndex = newIndices.length - 1;

        setGroups((prev) =>
          prev.map((g) => {
            if (g.id !== targetGroup!.id) return g;
            const initialOrder = Array.from(
              { length: newIndices.length },
              (_, i) => i
            );
            const newSubGroupId = g.subGroups.length;
            const newSubGroup: SubGroup = {
              subGroupId: newSubGroupId,
              indices: [newLocalIndex],
              displayOrder: [0],
              confirmed: false,
            };
            const updated = {
              ...g,
              indices: newIndices,
              originalTexts: newOrig,
              currentTexts: newCurr,
              displayOrder: [
                ...g.displayOrder,
                ...initialOrder.slice(g.displayOrder.length),
              ],
              selectedForSubGroup: newSel,
              subGroups: [...g.subGroups, newSubGroup],
            };
            updated.editCount = calculateEditCount(
              updated.currentTexts,
              updated.originalTexts
            );
            updated.addedWordCount = calculateAddedWordCount(
              updated.currentTexts,
              updated.originalTexts
            );
            return updated;
          })
        );
      }
    }
  };

  const toggleSubGroupCheck = (groupId: number, localIndex: number) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id === groupId && !g.confirmed) {
          const newSelected = [...g.selectedForSubGroup];
          newSelected[localIndex] = !newSelected[localIndex];
          return { ...g, selectedForSubGroup: newSelected };
        }
        return g;
      })
    );
  };

  const createSubGroupFromSelected = (groupId: number) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId || g.confirmed) return g;

        const selected: number[] = [];
        g.selectedForSubGroup.forEach((chk, i) => {
          if (chk) selected.push(i);
        });
        if (selected.length === 0) return g;

        const newSg: SubGroup = {
          subGroupId: nextSubGroupId,
          indices: selected.sort((a, b) => a - b),
          displayOrder: selected.map((_, i) => i),
          confirmed: false,
        };
        setNextSubGroupId((x) => x + 1);

        const updatedSubs = [...g.subGroups, newSg];
        const resetSelected = [...g.selectedForSubGroup];
        selected.forEach((i) => {
          resetSelected[i] = false;
        });

        return {
          ...g,
          subGroups: updatedSubs,
          selectedForSubGroup: resetSelected,
        };
      })
    );
  };

  const confirmSubGroup = (groupId: number, subGroupId: number) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        const newSubs = g.subGroups.map((sg) =>
          sg.subGroupId === subGroupId ? { ...sg, confirmed: true } : sg
        );
        return { ...g, subGroups: newSubs };
      })
    );
  };

  const unconfirmSubGroup = (groupId: number, subGroupId: number) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        const newSubs = g.subGroups.map((sg) =>
          sg.subGroupId === subGroupId ? { ...sg, confirmed: false } : sg
        );
        return { ...g, subGroups: newSubs };
      })
    );
  };

  const deleteSubGroup = (groupId: number, subGroupId: number) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id === groupId) {
          return {
            ...g,
            subGroups: g.subGroups.filter((sg) => sg.subGroupId !== subGroupId),
          };
        }
        return g;
      })
    );
  };

  const confirmGroup = (groupId: number) => {
    setGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, confirmed: true } : g))
    );
  };
  const deleteGroup = (groupId: number) => {
    setGroups((prev) => prev.filter((g) => g.id !== groupId));
  };

  const shuffleArray = <T,>(array: T[]): T[] =>
    [...array].sort(() => Math.random() - 0.5);

  const handleScramble = (groupId: number) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId || g.confirmed) return g;

        if (g.subGroups.length > 1) {
          const shuffledSubGroups = shuffleArray([...g.subGroups]);
          const newDisplayOrder: number[] = [];
          shuffledSubGroups.forEach((subGroup) => {
            subGroup.indices.forEach((localIndex, i) => {
              newDisplayOrder.push(localIndex);
            });
          });

          const unGroupedIndices = g.displayOrder.filter(
            (idx) => !g.subGroups.some((sg) => sg.indices.includes(idx))
          );
          newDisplayOrder.push(...unGroupedIndices);

          return {
            ...g,
            subGroups: shuffledSubGroups,
            displayOrder: newDisplayOrder,
          };
        }

        return g;
      })
    );
  };

  const handleMergeSubGroups = (groupId: number, subGroupId: number) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;

        const currentSubGroup = g.subGroups.find(
          (sg) => sg.subGroupId === subGroupId
        );
        const nextSubGroup = g.subGroups.find(
          (sg) => sg.subGroupId === subGroupId + 1
        );

        if (!currentSubGroup || !nextSubGroup) return g;

        const allIndices = [
          ...currentSubGroup.indices,
          ...nextSubGroup.indices,
        ];

        const newSubGroup: SubGroup = {
          subGroupId: currentSubGroup.subGroupId,
          indices: allIndices,
          displayOrder: Array.from({ length: allIndices.length }, (_, i) => i),
          confirmed: false,
        };

        const newSubGroups = g.subGroups
          .filter((sg) => sg.subGroupId !== subGroupId + 1)
          .map((sg) => ({
            ...sg,
            subGroupId:
              sg.subGroupId > subGroupId + 1
                ? sg.subGroupId - 1
                : sg.subGroupId,
          }));

        const finalSubGroups = newSubGroups.map((sg) =>
          sg.subGroupId === subGroupId ? newSubGroup : sg
        );

        return {
          ...g,
          subGroups: finalSubGroups,
        };
      })
    );
  };

  const removeFromSubGroup = (
    groupId: number,
    subGroupId: number,
    localIndex: number
  ) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;

        const newOriginal = [...g.originalTexts];
        const newCurrent = [...g.currentTexts];
        const newSelected = [...g.selectedForSubGroup];
        const newIndices = [...g.indices];

        newOriginal.splice(localIndex, 1);
        newCurrent.splice(localIndex, 1);
        newSelected.splice(localIndex, 1);
        newIndices.splice(localIndex, 1);

        const newDisp: number[] = [];
        for (const d of g.displayOrder) {
          if (d === localIndex) {
            // skip
          } else if (d > localIndex) {
            newDisp.push(d - 1);
          } else {
            newDisp.push(d);
          }
        }

        const newSubGroups = g.subGroups
          .map((sg) => {
            const filtered = sg.indices
              .filter((idx) => idx !== localIndex)
              .map((idx) => (idx > localIndex ? idx - 1 : idx));
            return {
              ...sg,
              indices: filtered,
              displayOrder: Array.from(
                { length: filtered.length },
                (_, i) => i
              ),
            };
          })
          .filter((sg) => sg.indices.length > 0);

        const updated = {
          ...g,
          indices: newIndices,
          originalTexts: newOriginal,
          currentTexts: newCurrent,
          selectedForSubGroup: newSelected,
          displayOrder: newDisp,
          subGroups: newSubGroups,
        };

        return {
          ...updated,
          editCount: calculateEditCount(
            updated.currentTexts,
            updated.originalTexts
          ),
          addedWordCount: calculateAddedWordCount(
            updated.currentTexts,
            updated.originalTexts
          ),
        };
      })
    );
  };

  const getNonDeletedSubGroupText = (
    group: Group,
    subGroup: SubGroup
  ): string => {
    return subGroup.indices
      .map((idx) => group.currentTexts[idx])
      .filter((text) => text !== "")
      .join("/");
  };

  const getSubGroupDisplayText = (group: Group, subGroup: SubGroup): string => {
    const nonDeletedWords = subGroup.indices
      .map((idx) => ({
        text: group.currentTexts[idx],
        originalText: group.originalTexts[idx],
      }))
      .filter(({ text }) => text !== "");

    if (!Array.isArray(nonDeletedWords)) {
      return "3";
    }

    return nonDeletedWords.map(({ text }) => text).join(" ");
  };

  const numberToKorean = (num: number): string => {
    const arr = [
      "영",
      "한", // 기존 "하나" → "한"
      "두", // 기존 "두" 또는 "둘" → "두"
      "세", // 기존 "세" 또는 "셋" → "세"
      "네", // 기존 "넷" → "네"
      "다섯",
      "여섯",
      "일곱",
      "여덟",
      "아홉",
    ];
    if (num < arr.length) return arr[num];
    return String(num);
  };

  // 전체 서브그룹 추가 기능
  // 여기서 렌더링 시에 첫 번째 단어는 생략하고 있으므로,
  // handleLineToSubGroup에서도 첫 번째 단어를 제외한 배열을 사용합니다.
  // 단, 마지막 단어가 빈 문자열로 남는 문제를 방지하기 위해 filter를 적용합니다.
  const handleLineToSubGroup = (lineIdx: number) => {
    // 원본 배열에서 첫 번째 단어 제외 후, 빈 문자열은 걸러냅니다.
    const wordsToProcess = lines[lineIdx]
      .slice(1)
      .filter((word) => word.text.trim() !== "");

    // 1. 미확정 그룹 찾기 또는 새로 생성
    let targetGroup = groups.find((gr) => !gr.confirmed);
    if (!targetGroup) {
      const newGroup: Group = {
        id: nextGroupId,
        confirmed: false,
        editCount: 0,
        addedWordCount: 0,
        indices: [],
        originalTexts: [],
        currentTexts: [],
        displayOrder: [],
        subGroups: [],
        selectedForSubGroup: [],
      };
      setGroups((prev) => [...prev, newGroup]);
      setNextGroupId((x) => x + 1);
      targetGroup = newGroup;
    }

    // 2. wordsToProcess에 대해 새 배열 생성
    //    각 단어의 글로벌 인덱스는 원본 배열에서 첫 번째 단어를 제외한 위치이므로 (i+1) 사용
    const startLocalIndex = targetGroup.indices.length;
    const newIndices = wordsToProcess.map((_, i) =>
      getGlobalIndex(lineIdx, i + 1)
    );
    const newOriginals = wordsToProcess.map((word) => word.text);
    // 두 번째 단어부터 마지막 단어까지 모두 소문자로 변환하여 저장
    const newCurrents = wordsToProcess.map((word) => word.text.toLowerCase());

    // 3. wordsToProcess의 각 단어에 대해 개별 하위 그룹(SubGroup) 생성
    const newSubGroups: SubGroup[] = [];
    let subGroupIdCounter = targetGroup.subGroups.length;
    for (let i = 0; i < newOriginals.length; i++) {
      newSubGroups.push({
        subGroupId: subGroupIdCounter,
        indices: [startLocalIndex + i],
        displayOrder: [0],
        confirmed: false,
      });
      subGroupIdCounter++;
    }

    // 4. 기존 그룹에 새로 생성한 배열들을 추가하여 업데이트
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id !== targetGroup!.id) return g;
        return {
          ...g,
          indices: [...g.indices, ...newIndices],
          originalTexts: [...g.originalTexts, ...newOriginals],
          currentTexts: [...g.currentTexts, ...newCurrents],
          displayOrder: [
            ...g.displayOrder,
            ...Array.from(
              { length: newOriginals.length },
              (_, i) => g.displayOrder.length + i
            ),
          ],
          selectedForSubGroup: [
            ...g.selectedForSubGroup,
            ...Array(newOriginals.length).fill(false),
          ],
          subGroups: [...g.subGroups, ...newSubGroups],
        };
      })
    );
  };

  /********************************************************
   * 렌더링
   ********************************************************/
  return (
    <div className="border rounded-lg p-4 mb-4">
      {/* 헤더 */}
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-bold text-gray-700">{taskName}</h2>
        <div className="text-sm text-gray-500">
          (Ctrl+클릭: 단어를 SubGroup에 바로 추가 & 확정, 더블 클릭: 한 줄 편집)
        </div>
      </div>

      {/* 원본 문장 표시 */}
      {lines.map((wordArr, lineIdx) => {
        const isEditingLine = editingLine && editingLine.lineIdx === lineIdx;
        if (isEditingLine) {
          return (
            <div key={lineIdx} className="mb-2">
              <input
                className="border rounded px-2 py-1 w-full"
                value={editingLine.value}
                onChange={handleLineInputChange}
                onBlur={confirmLineEdit}
                onKeyDown={handleLineKeyDown}
                autoFocus
              />
            </div>
          );
        }

        return (
          <div
            key={lineIdx}
            className="mb-2 flex items-start gap-2"
            onDoubleClick={() => handleLineDoubleClick(lineIdx)}
          >
            <div className="flex-1">
              {/* 렌더링 시 첫 번째 단어만 제외 */}
              {wordArr.slice(1).map((word, index) => {
                const adjustedIdx = index + 1; // 원래 단어 인덱스 (첫 번째 단어 제외 시 보정)
                const globalIndex = getGlobalIndex(lineIdx, adjustedIdx);
                const foundGroup = groups.find((g) =>
                  g.indices.includes(globalIndex)
                );
                const displayText = foundGroup?.confirmed
                  ? "______"
                  : word.text;
                return (
                  <span
                    key={adjustedIdx}
                    className={`inline-block px-1 cursor-pointer ${
                      foundGroup && !foundGroup.confirmed ? "bg-yellow-100" : ""
                    }`}
                    onClick={(e) => handleWordClick(e, lineIdx, adjustedIdx)}
                  >
                    {displayText}
                  </span>
                );
              })}
            </div>

            {/* "전체 서브그룹 추가" 버튼 (필요 시 구현) */}
            {!wordArr
              .slice(1)
              .some(
                (_, idx) =>
                  groups.find((g) =>
                    g.indices.includes(getGlobalIndex(lineIdx, idx + 1))
                  )?.confirmed
              ) && (
              <button
                onClick={() => handleLineToSubGroup(lineIdx)}
                className="px-2 py-1 text-xs bg-blue-100 hover:bg-blue-200 rounded whitespace-nowrap"
              >
                전체 서브그룹 추가
              </button>
            )}
          </div>
        );
      })}

      {/* 생성된 그룹 목록 등 추가 렌더링 코드 */}
      <div className="mt-4 space-y-2">
        {groups.map((group) => (
          <div
            key={group.id}
            className="flex flex-col p-4 bg-gray-50 rounded-lg shadow-sm"
          >
            <div className="flex justify-between items-center mb-2">
              <div>
                <span className="font-semibold">그룹 {group.id}</span>
                <span className="ml-2 text-sm text-gray-500">
                  (어형 변형: {group.editCount}회, 단어 추가:{" "}
                  {group.addedWordCount}회)
                </span>
              </div>
              <div className="flex gap-2">
                {!group.confirmed && (
                  <>
                    <button
                      onClick={() => handleScramble(group.id)}
                      className="px-3 py-1 text-sm bg-purple-500 text-white rounded hover:bg-purple-600"
                    >
                      스크램블
                    </button>
                    <button
                      onClick={() => confirmGroup(group.id)}
                      className="px-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600"
                    >
                      문제 확정
                    </button>
                  </>
                )}
                <button
                  onClick={() => deleteGroup(group.id)}
                  className="px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600"
                >
                  그룹 삭제
                </button>
              </div>
            </div>

            {group.subGroups.length > 0 && (
              <div className="mb-2">
                <div className="font-semibold text-sm mb-1">하위 그룹들</div>
                {group.subGroups.map((subGroup) => (
                  <div
                    key={subGroup.subGroupId}
                    className="pl-4 py-1 border-l border-gray-300 mb-1"
                  >
                    <div className="flex gap-2 items-center">
                      <span className="text-sm">
                        {subGroup.confirmed && (
                          <span className="text-xs text-green-700 ml-2">
                            (확정됨)
                          </span>
                        )}
                      </span>
                      {subGroup.confirmed && !group.confirmed && (
                        <button
                          onClick={() =>
                            unconfirmSubGroup(group.id, subGroup.subGroupId)
                          }
                          className="text-xs px-2 py-1 bg-yellow-100 rounded hover:bg-yellow-200"
                        >
                          확정 해제
                        </button>
                      )}
                    </div>
                    <SubGroupItem
                      group={group}
                      subGroup={subGroup}
                      onChangeText={(localIndex, newValue) =>
                        handleWordEdit(group.id, localIndex, newValue)
                      }
                      onSoftDeleteWord={(localIndex) =>
                        handleSubGroupWordSoftDelete(group.id, localIndex)
                      }
                      onRemoveFromSubGroup={(localIndex) =>
                        removeFromSubGroup(
                          group.id,
                          subGroup.subGroupId,
                          localIndex
                        )
                      }
                      onMergeWithNext={() =>
                        handleMergeSubGroups(group.id, subGroup.subGroupId)
                      }
                    />
                  </div>
                ))}
              </div>
            )}

            {!group.confirmed && (
              <button
                onClick={() => createSubGroupFromSelected(group.id)}
                disabled={
                  !group.selectedForSubGroup.some((selected) => selected)
                }
                className={`mb-2 px-3 py-1 text-sm rounded ${
                  group.selectedForSubGroup.some((selected) => selected)
                    ? "bg-green-400 text-white hover:bg-green-500"
                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }`}
              >
                선택된 단어로 하위 그룹 만들기
                {group.selectedForSubGroup.filter((selected) => selected)
                  .length > 0 &&
                  ` (${
                    group.selectedForSubGroup.filter((selected) => selected)
                      .length
                  }개)`}
              </button>
            )}

            <div className="mt-2 space-y-1">
              {group.displayOrder.map((orderIdx, i) => {
                const localIndex = group.displayOrder[orderIdx];
                const curVal = group.currentTexts[localIndex];
                const oriVal = group.originalTexts[localIndex];
                const isChanged = curVal !== oriVal;

                const isInSubGroup = group.subGroups.some((sg) =>
                  sg.indices.includes(localIndex)
                );
                if (isInSubGroup) return null;

                return (
                  <div key={orderIdx} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={group.selectedForSubGroup[localIndex] || false}
                      onChange={() => toggleSubGroupCheck(group.id, localIndex)}
                      disabled={group.confirmed}
                    />
                    <input
                      type="text"
                      value={curVal}
                      onChange={(e) =>
                        handleWordEdit(group.id, localIndex, e.target.value)
                      }
                      className={`px-2 py-1 border rounded text-sm flex-1 ${
                        isChanged ? "bg-green-100" : "bg-white"
                      }`}
                      placeholder="(삭제된 단어)"
                    />
                    <button
                      onClick={() => handleWordRemove(group.id, localIndex)}
                      className="px-2 py-1 text-xs bg-red-100 hover:bg-red-200 rounded"
                    >
                      삭제
                    </button>
                    <button
                      onClick={() => handleWordSoftDelete(group.id, localIndex)}
                      className="px-2 py-1 text-xs bg-gray-200 hover:bg-gray-300 rounded"
                    >
                      소프트 삭제 (단어 추가)
                    </button>
                    {isChanged && (
                      <button
                        onClick={() =>
                          handleWordEdit(group.id, localIndex, oriVal)
                        }
                        className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded"
                      >
                        원복
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6">
        {groups
          .filter((g) => g.confirmed)
          .map((grp, i) => {
            const problemTitle = `문제 ${i + 1} (그룹 ${grp.id})`;
            const conditionJSX = (
              <div className="space-y-1 mb-2">
                {grp.editCount > 0 && (
                  <div>{numberToKorean(grp.editCount)} 단어 어형 변형</div>
                )}
                {grp.addedWordCount > 0 && (
                  <div>{numberToKorean(grp.addedWordCount)} 단어 추가</div>
                )}
              </div>
            );

            let viewString = "";
            if (grp.subGroups.length === 0) {
              const nonEmpty = grp.displayOrder
                .map((idx) => grp.currentTexts[idx])
                .filter((w) => w !== "");
              viewString = nonEmpty.join(" ");
            } else {
              const subGroupStrings = grp.subGroups.map((sg) => {
                const words = sg.displayOrder
                  .map(
                    (orderIdx) => grp.currentTexts[sg.indices[orderIdx]] || ""
                  )
                  .filter((w) => w !== "")
                  .join(" ");
                return words;
              });
              viewString = subGroupStrings.filter((s) => s !== "").join(" / ");
            }

            const arrowJSX = lines.map((wordArr, lineIdx) => {
              const has = wordArr.some((_, wIdx) => {
                const gIdx = getGlobalIndex(lineIdx, wIdx);
                return grp.indices.includes(gIdx);
              });
              if (!has) return null;

              return (
                <div key={lineIdx} className="mb-1">
                  {wordArr.map((word, wIdx) => {
                    const gIdx = getGlobalIndex(lineIdx, wIdx);
                    const isIn = grp.indices.includes(gIdx);
                    return (
                      <span key={wIdx} className="mx-1">
                        {isIn ? "_".repeat(word.text.length) : word.text}
                      </span>
                    );
                  })}
                </div>
              );
            });

            const answerJSX = <div>{grp.originalTexts.join(" ")}</div>;

            return (
              <div
                key={grp.id}
                className="p-4 mb-4 bg-blue-50 rounded-lg shadow-sm"
              >
                <h3 className="font-semibold text-blue-800 mb-2">
                  {problemTitle}
                </h3>
                <div className="text-blue-700 mb-2">
                  <div className="font-semibold">조건:</div>
                  {conditionJSX}
                </div>
                <div className="text-blue-700 mb-2">
                  <div className="font-semibold">보기:</div>
                  <div>{viewString}</div>
                </div>
                <div className="text-blue-700 mb-2">
                  <div className="font-semibold">화살표:</div>
                  <div>{arrowJSX}</div>
                </div>
                <div className="text-blue-700">
                  <div className="font-semibold">답:</div>
                  {answerJSX}
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
};

export default Task3Component;

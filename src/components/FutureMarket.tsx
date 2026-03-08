"use client";

import React, { useState, useEffect, useRef } from "react";
import { useProblemStore } from "@/store/problemStore";
import Task3Component from "./Task3Component";

interface Task {
  taskName: string;
  type: string; // 과업의 유형
  question?: string;
  options?: string[];
  answer?: string | string[];
  output?: string[]; // 과업3을 위한 output 배열
  answers?: string[];
}

const extractJsonFromText = (text: string) => {
  return text.replaceAll("```", "").replaceAll("json", "");
};

const TaskComponent: React.FC<{ task: Task }> = ({ task }) => {
  const { taskName, type, question, options, answer, output, answers } = task;

  if (output && Array.isArray(output)) {
    return <Task3Component task={task} />;
  }

  const [questionValue, setQuestionValue] = useState(question || "");
  const [isEditingQuestion, setIsEditingQuestion] = useState(false);
  const [optionsValue, setOptionsValue] = useState<string[]>(options || []);
  const [editingOptionIndex, setEditingOptionIndex] = useState<number | null>(
    null,
  );
  const [isSimplifying, setIsSimplifying] = useState<number | null>(null);
  const [isElaborating, setIsElaborating] = useState<number | null>(null);
  const [answerValue, setAnswerValue] = useState(
    Array.isArray(answer) ? answer.join(", ") : answer || "",
  );
  const [isEditingAnswer, setIsEditingAnswer] = useState(false);
  const [answersValue, setAnswersValue] = useState(
    answers ? answers.join(", ") : "",
  );
  const [isEditingAnswers, setIsEditingAnswers] = useState(false);

  const handleOptionChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    index: number,
  ) => {
    const newOptions = [...optionsValue];
    newOptions[index] = e.target.value;
    setOptionsValue(newOptions);
  };

  const handleSimplify = async (index: number) => {
    try {
      setIsSimplifying(index);
      const response = await fetch("/api/simplify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: optionsValue[index] }),
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => null);
        console.error("Simplify API error:", response.status, errBody);
        throw new Error(
          `Failed to simplify text: ${errBody?.details || response.statusText}`,
        );
      }

      const data = await response.json();
      const newOptions = [...optionsValue];
      const oldOption = newOptions[index];
      const newOption = `${data.simplifiedText} (${oldOption})`;
      newOptions[index] = newOption;
      setOptionsValue(newOptions);

      if (typeof answer === "string" && answer === oldOption) {
        setAnswerValue(newOption);
      } else if (Array.isArray(answer)) {
        const newAnswer = answer.map((ans) =>
          ans === oldOption ? newOption : ans,
        );
        setAnswerValue(newAnswer.join(", "));
      }
      if (answers) {
        const newAnswers = answers.map((ans) =>
          ans === oldOption ? newOption : ans,
        );
        setAnswersValue(newAnswers.join(", "));
      }
    } catch (error) {
      console.error("Error simplifying text:", error);
    } finally {
      setIsSimplifying(null);
    }
  };

  const handleElaborate = async (index: number) => {
    try {
      setIsElaborating(index);
      const response = await fetch("/api/elaborate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: optionsValue[index] }),
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => null);
        console.error("Elaborate API error:", response.status, errBody);
        throw new Error(
          `Failed to elaborate text: ${errBody?.details || response.statusText}`,
        );
      }

      const data = await response.json();
      const newOptions = [...optionsValue];
      const oldOption = newOptions[index];
      const newOption = `${data.elaboratedText} (${oldOption})`;
      newOptions[index] = newOption;
      setOptionsValue(newOptions);

      if (typeof answer === "string" && answer === oldOption) {
        setAnswerValue(newOption);
      } else if (Array.isArray(answer)) {
        const newAnswer = answer.map((ans) =>
          ans === oldOption ? newOption : ans,
        );
        setAnswerValue(newAnswer.join(", "));
      }
      if (answers) {
        const newAnswers = answers.map((ans) =>
          ans === oldOption ? newOption : ans,
        );
        setAnswersValue(newAnswers.join(", "));
      }
    } catch (error) {
      console.error("Error elaborating text:", error);
    } finally {
      setIsElaborating(null);
    }
  };

  return (
    <div className="task border rounded-lg p-4 transition-all mb-4">
      <div className="mt-2">
        <div className="text-sm text-gray-500 mb-2">유형: {type}</div>

        {isEditingQuestion ? (
          <input
            type="text"
            className="border p-1 w-full"
            value={questionValue}
            onChange={(e) => setQuestionValue(e.target.value)}
            onBlur={() => setIsEditingQuestion(false)}
            autoFocus
          />
        ) : (
          questionValue && (
            <p
              className="text-gray-600"
              onDoubleClick={() => setIsEditingQuestion(true)}
            >
              {questionValue}
            </p>
          )
        )}

        {optionsValue && optionsValue.length > 0 && (
          <ul className="list-none space-y-2 mt-2">
            {optionsValue.map((option, index) => {
              const isEditing = editingOptionIndex === index;
              return (
                <li
                  key={index}
                  className="text-gray-600 flex items-center gap-2"
                >
                  {isEditing ? (
                    <>
                      <input
                        type="text"
                        className="border p-1 flex-grow"
                        value={option}
                        onChange={(e) => handleOptionChange(e, index)}
                        onBlur={() => setEditingOptionIndex(null)}
                        autoFocus
                      />
                    </>
                  ) : (
                    <>
                      <span
                        className="flex-grow"
                        onDoubleClick={() => setEditingOptionIndex(index)}
                      >
                        {option}
                      </span>
                      <button
                        onClick={() => handleSimplify(index)}
                        className="px-2 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors select-none"
                        disabled={isSimplifying === index}
                      >
                        {isSimplifying === index
                          ? "Simplifying..."
                          : "Simplify"}
                      </button>
                      <button
                        onClick={() => handleElaborate(index)}
                        className="px-2 py-1 text-sm bg-green-500 text-white rounded hover:bg-green-600 transition-colors ml-2 select-none"
                        disabled={isElaborating === index}
                      >
                        {isElaborating === index
                          ? "Elaborating..."
                          : "Elaborate"}
                      </button>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {answer !== undefined && (
          <div className="mt-4">
            <strong className="text-blue-500">정답:</strong>{" "}
            {isEditingAnswer ? (
              <input
                type="text"
                className="border p-1 w-full"
                value={answerValue}
                onChange={(e) => setAnswerValue(e.target.value)}
                onBlur={() => setIsEditingAnswer(false)}
                autoFocus
              />
            ) : (
              <span onDoubleClick={() => setIsEditingAnswer(true)}>
                {answerValue}
              </span>
            )}
          </div>
        )}

        {answers && (
          <div className="mt-4">
            <strong className="text-blue-500">정답:</strong>{" "}
            {isEditingAnswers ? (
              <input
                type="text"
                className="border p-1 w-full"
                value={answersValue}
                onChange={(e) => setAnswersValue(e.target.value)}
                onBlur={() => setIsEditingAnswers(false)}
                autoFocus
              />
            ) : (
              <span onDoubleClick={() => setIsEditingAnswers(true)}>
                {answersValue}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const FutureMarket: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const { data, editableText, setEditableText } = useProblemStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingCount, setLoadingCount] = useState(0);
  const [isCreatingBlank, setIsCreatingBlank] = useState(false);

  const handleCreateBlank = async () => {
    try {
      setIsCreatingBlank(true);

      const response = await fetch("/api/blank", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: editableText,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to create blank problem");
      }

      const data = await response.json();
      console.log("Raw API response:", data);

      const jsonText = extractJsonFromText(data.result);
      console.log("Extracted JSON text:", jsonText);

      const parsedData = JSON.parse(jsonText);
      console.log("Parsed data:", parsedData);

      if (
        !parsedData.tasks ||
        !Array.isArray(parsedData.tasks) ||
        parsedData.tasks.length === 0
      ) {
        throw new Error("Invalid task data received");
      }

      const newTask8 = parsedData.tasks[0];
      console.log("New Task 8:", newTask8);

      setTasks((prevTasks) => {
        console.log("Previous tasks:", prevTasks);
        // Add new task8 to the existing tasks
        const newTasks = [
          ...prevTasks,
          { ...newTask8, taskName: `과업8-${prevTasks.length + 1}` },
        ];
        console.log("Updated tasks:", newTasks);
        return newTasks;
      });

      console.log("Blank problem created and tasks updated");
    } catch (error) {
      console.error("Error creating blank problem:", error);
    } finally {
      setIsCreatingBlank(false);
    }
  };

  const didFetchRef = useRef(false);

  const fetchProblemData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const englishText = data.matching.map((item) => item.english).join("\n");
      const koreanText = data.matching.map((item) => item.korean).join("\n");

      const response = await fetch("/api/problem", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          english: englishText,
          korean: koreanText,
        }),
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => null);
        console.error("Problem API error:", response.status, errBody);
        throw new Error(
          `AI 서버와의 오류가 있습니다: ${errBody?.details || response.statusText}`,
        );
      }

      const problemData = await response.json();

      console.log("problemData.source: " + problemData.source);

      const extractedData = extractJsonFromText(problemData.elaboratedText) as {
        tasks: any;
        isReady: boolean;
      };

      console.log(JSON.parse(extractedData));

      if (extractedData) {
        setTasks(JSON.parse(extractedData).tasks);
      } else {
        setError("Failed to parse the response data");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!didFetchRef.current) {
      didFetchRef.current = true;

      fetchProblemData();
    }
  }, []);

  useEffect(() => {
    const combinedText = data.matching.map((item) => item.english).join(" ");

    setEditableText(combinedText);
  }, [data, setEditableText]);

  useEffect(() => {
    let timer: NodeJS.Timeout;

    if (isLoading) {
      timer = setInterval(() => {
        setLoadingCount((prev) => prev + 1);
      }, 1000);
    }

    return () => {
      if (timer) clearInterval(timer);
      setLoadingCount(0);
    };
  }, [isLoading]);

  if (error) {
    return <div className="text-red-500">Error: {error}</div>;
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center space-x-2">
        <div>
          본문에 맞는 영어 문제 (과업1 ~ 과업8)까지 수행 중입니다... 잠시만
          기다려 주세요.
        </div>
        <div className="text-blue-500">({loadingCount}s)</div>
      </div>
    );
  }

  return (
    <main className="tasks p-8">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Tasks</h1>

      {tasks.map((task, index) => (
        <TaskComponent key={index} task={task} />
      ))}

      <div className="mt-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-800">본문 내용</h2>
          <button
            onClick={handleCreateBlank}
            disabled={isCreatingBlank}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isCreatingBlank ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="none"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                <span>생성 중...</span>
              </>
            ) : (
              "빈칸 문제 만들기"
            )}
          </button>
        </div>

        <div className="p-4 bg-white border rounded-lg shadow-sm hover:shadow-md transition-shadow">
          <textarea
            className="w-full min-h-[100px] text-gray-800 p-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={editableText}
            onChange={(e) => setEditableText(e.target.value)}
          />
        </div>
      </div>
    </main>
  );
};

export default FutureMarket;

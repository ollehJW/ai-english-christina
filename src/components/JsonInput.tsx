import React, { useState, useRef } from "react";
import { validateJsonData } from "@/utils/jsonValidator";

interface JsonInputProps {
  onJsonSubmit: (data: any) => void;
}

const JsonInput: React.FC<JsonInputProps> = ({ onJsonSubmit }) => {
  const [jsonText, setJsonText] = useState("");
  const [error, setError] = useState<string | null>(null);
  // 파일 선택 input을 제어하기 위한 ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 텍스트 영역의 JSON을 파싱하고 검증한 후 부모 컴포넌트에 전달하는 함수
  const handleSubmit = () => {
    try {
      const jsonData = JSON.parse(jsonText);
      const validation = validateJsonData(jsonData);

      if (!validation.isValid) {
        setError(validation.error);
        return;
      }

      onJsonSubmit(jsonData);
      setError(null);
    } catch (err) {
      setError("올바른 JSON 형식이 아닙니다");
    }
  };

  // 현재 텍스트 영역의 JSON을 파일로 저장하는 함수
  const handleSave = () => {
    try {
      const jsonData = JSON.parse(jsonText);
      const validation = validateJsonData(jsonData);

      if (!validation.isValid) {
        setError(validation.error);
        return;
      }

      // 보기 좋게 포맷팅된 JSON 문자열 생성
      const fileData = JSON.stringify(jsonData, null, 2);
      const blob = new Blob([fileData], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "data.json";
      a.click();
      URL.revokeObjectURL(url);
      setError(null);
    } catch (err) {
      setError("올바른 JSON 형식이 아닙니다");
    }
  };

  // 파일 입력으로 선택한 JSON 파일을 읽어 텍스트 영역에 표시하고 검증 후 전달하는 함수
  const handleLoad = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result;
        if (typeof text !== "string") {
          throw new Error("파일 읽기 오류");
        }
        const jsonData = JSON.parse(text);
        const validation = validateJsonData(jsonData);

        if (!validation.isValid) {
          setError(validation.error);
          return;
        }
        // 읽어온 JSON 데이터를 보기 좋게 포맷팅하여 텍스트 영역에 설정
        setJsonText(JSON.stringify(jsonData, null, 2));
        onJsonSubmit(jsonData);
        setError(null);
      } catch (err) {
        setError("파일을 불러오는 중 오류가 발생했습니다");
      }
    };
    reader.readAsText(file);
    // 파일 선택 후 input 초기화 (동일 파일 재선택 가능하도록)
    event.target.value = "";
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-4">
      <textarea
        value={jsonText}
        onChange={(e) => setJsonText(e.target.value)}
        className="w-full h-64 p-4 border rounded-lg font-mono text-sm resize-y"
        placeholder="여기에 JSON을 입력하세요..."
      />
      {error && <div className="mt-2 text-red-500 text-sm">{error}</div>}
      <div className="mt-4 flex space-x-4">
        <button
          onClick={handleSubmit}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
        >
          적용하기
        </button>
        <button
          onClick={handleSave}
          className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
        >
          저장하기
        </button>
        {/* label을 클릭하면 숨겨진 file input이 활성화됩니다 */}
        <label className="bg-yellow-500 text-white px-4 py-2 rounded hover:bg-yellow-600 cursor-pointer">
          불러오기
          <input
            type="file"
            accept=".json"
            onChange={handleLoad}
            className="hidden"
            ref={fileInputRef}
          />
        </label>
      </div>
    </div>
  );
};

export default JsonInput;

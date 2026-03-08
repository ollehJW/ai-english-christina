"use client";

import { FC, useCallback, useEffect, useState } from "react";
import "../styles/fonts.css";

const measureText = (text: string, font: string): number => {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return 100;
  ctx.font = font;
  return ctx.measureText(text).width;
};

interface TitleHeaderProps {
  firstLine: string;
  setFirstLine: (value: string) => void;
  titleText: string;
  setTitleText: (value: string) => void;
  checkboxText: string;
  setCheckboxText: (value: string) => void;
}

const TitleHeader: FC<TitleHeaderProps> = ({
  firstLine,
  setFirstLine,
  titleText,
  setTitleText,
  checkboxText,
  setCheckboxText,
}) => {
  const getWidth = useCallback(
    (value: string, placeholder: string, font: string) => {
      const text = value || placeholder;
      return measureText(text, font) + 4;
    },
    [],
  );

  const [inputWidths, setInputWidths] = useState<{
    firstLine: number | undefined;
    titleText: number | undefined;
    checkboxText: number | undefined;
  }>({ firstLine: undefined, titleText: undefined, checkboxText: undefined });

  useEffect(() => {
    setInputWidths({
      firstLine: getWidth(firstLine, "2025.9.고1 34번", "20pt Ghanachocolate"),
      titleText: getWidth(
        titleText,
        "비선형 편집 시스템의 장점",
        "15pt Ghanachocolate",
      ),
      checkboxText: getWidth(
        checkboxText,
        "□제목 ☑내용일치 □순서 □삽입(⑤) ☑영작(③)",
        "11pt GangwonEduBold",
      ),
    });
  }, [firstLine, titleText, checkboxText, getWidth]);

  return (
    <div
      className="mb-4"
      style={{
        width: "770px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 0,
      }}
    >
      {/* 1줄: 가나초콜릿, 20pt 비율, 배경 #FFD700 */}
      <div style={{ backgroundColor: "#FFD700", lineHeight: 1 }}>
        <input
          type="text"
          value={firstLine}
          onChange={(e) => setFirstLine(e.target.value)}
          style={{
            fontFamily: "Ghanachocolate",
            fontSize: "20pt",
            textAlign: "center",
            background: "transparent",
            border: "none",
            outline: "none",
            padding: 0,
            margin: 0,
            lineHeight: 1,
            width: inputWidths.firstLine,
            color: "#000000",
          }}
          placeholder="2025.9.고1 34번"
        />
      </div>

      {/* 2줄: 가나초콜릿, 15pt 비율, 배경 #BDEA90 */}
      <div style={{ backgroundColor: "#BDEA90", lineHeight: 1, marginTop: 8 }}>
        <input
          type="text"
          value={titleText}
          onChange={(e) => setTitleText(e.target.value)}
          style={{
            fontFamily: "Ghanachocolate",
            fontSize: "15pt",
            textAlign: "center",
            background: "transparent",
            border: "none",
            outline: "none",
            padding: 0,
            margin: 0,
            lineHeight: 1,
            width: inputWidths.titleText,
            color: "#000000",
          }}
          placeholder="비선형 편집 시스템의 장점"
        />
      </div>

      {/* 3줄: 강원교육모두bold(GangwonEdu), 11pt 비율, 배경 없음 */}
      <div style={{ lineHeight: 1 }}>
        <input
          type="text"
          value={checkboxText}
          onChange={(e) => setCheckboxText(e.target.value)}
          style={{
            fontFamily: "GangwonEduBold",
            fontSize: "11pt",
            textAlign: "center",
            background: "transparent",
            border: "none",
            outline: "none",
            padding: 0,
            margin: 0,
            lineHeight: 1,
            width: inputWidths.checkboxText,
            color: "#000000",
          }}
          placeholder="□제목 ☑내용일치 □순서 □삽입(⑤) ☑영작(③)"
        />
      </div>
    </div>
  );
};

export default TitleHeader;

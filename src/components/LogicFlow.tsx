"use client";

import { FC, useEffect, useRef, useState } from "react";

export interface LogicFlowData {
  text: string;
  bold: boolean;
  underline: boolean;
  html?: string;
}

interface LogicFlowProps {
  data: LogicFlowData;
  onChange: (data: LogicFlowData) => void;
  sentenceIndex?: number;
}

const getInitialHtml = (d: LogicFlowData): string => {
  if (d.html != null) return d.html;
  let content = d.text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br>");
  if (d.bold) content = `<b>${content}</b>`;
  if (d.underline) content = `<u>${content}</u>`;
  return content;
};

const LogicFlow: FC<LogicFlowProps> = ({ data, onChange, sentenceIndex }) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isBoldActive, setIsBoldActive] = useState(false);
  const [isItalicActive, setIsItalicActive] = useState(false);
  const [isUnderlineActive, setIsUnderlineActive] = useState(false);

  useEffect(() => {
    if (editorRef.current && document.activeElement !== editorRef.current) {
      editorRef.current.innerHTML = getInitialHtml(data);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.html, data.text, data.bold, data.underline]);

  const updateFormatState = () => {
    setIsBoldActive(document.queryCommandState("bold"));
    setIsItalicActive(document.queryCommandState("italic"));
    setIsUnderlineActive(document.queryCommandState("underline"));
  };

  const applyFormat = (command: "bold" | "italic" | "underline") => {
    editorRef.current?.focus();
    document.execCommand(command, false);
    if (editorRef.current) {
      onChange({
        ...data,
        html: editorRef.current.innerHTML,
        text: editorRef.current.innerText,
      });
    }
    updateFormatState();
  };

  const handleInput = () => {
    if (editorRef.current) {
      onChange({
        ...data,
        html: editorRef.current.innerHTML,
        text: editorRef.current.innerText,
      });
    }
  };

  useEffect(() => {
    const handler = () => {
      if (document.activeElement === editorRef.current) {
        updateFormatState();
      }
    };
    document.addEventListener("selectionchange", handler);
    return () => document.removeEventListener("selectionchange", handler);
  }, []);

  const printHtml = data.html != null ? data.html : getInitialHtml(data);

  return (
    <div style={{ minWidth: "140px", maxWidth: "140px" }}>
      <div className="flex gap-1 mb-1 logic-flow-buttons">
        <button
          onMouseDown={(e) => {
            e.preventDefault();
            applyFormat("bold");
          }}
          style={{
            fontWeight: "bold",
            fontSize: "11px",
            padding: "1px 5px",
            borderRadius: "4px",
            borderTop: "1px solid #ccc",
            borderLeft: "1px solid #ccc",
            borderRight: "1px solid #ccc",
            borderBottom: isBoldActive ? "2px solid #008000" : "1px solid #ccc",
            backgroundColor: isBoldActive ? "#e6f5e6" : "white",
            cursor: "pointer",
          }}
        >
          B
        </button>
        <button
          onMouseDown={(e) => {
            e.preventDefault();
            applyFormat("italic");
          }}
          style={{
            fontStyle: "italic",
            fontSize: "11px",
            padding: "1px 5px",
            borderRadius: "4px",
            borderTop: "1px solid #ccc",
            borderLeft: "1px solid #ccc",
            borderRight: "1px solid #ccc",
            borderBottom: isItalicActive
              ? "2px solid #008000"
              : "1px solid #ccc",
            backgroundColor: isItalicActive ? "#e6f5e6" : "white",
            cursor: "pointer",
          }}
        >
          I
        </button>
        <button
          onMouseDown={(e) => {
            e.preventDefault();
            applyFormat("underline");
          }}
          style={{
            textDecoration: "underline",
            fontSize: "11px",
            padding: "1px 5px",
            borderRadius: "4px",
            borderTop: "1px solid #ccc",
            borderLeft: "1px solid #ccc",
            borderRight: "1px solid #ccc",
            borderBottom: isUnderlineActive
              ? "2px solid #008000"
              : "1px solid #ccc",
            backgroundColor: isUnderlineActive ? "#e6f5e6" : "white",
            cursor: "pointer",
          }}
        >
          U
        </button>
      </div>
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        onKeyUp={updateFormatState}
        onMouseUp={updateFormatState}
        className="logic-flow-editor"
        data-placeholder={
          sentenceIndex != null ? `${sentenceIndex + 1}번 Logic` : "Logic Flow"
        }
        style={{
          width: "100%",
          minHeight: sentenceIndex != null ? "60px" : "200px",
          fontFamily: "GangwonEdu",
          fontSize: "12px",
          color: "#008000",
          border: "1px solid #ddd",
          borderRadius: "6px",
          padding: "6px",
          outline: "none",
          lineHeight: "1.6",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          boxSizing: "border-box",
        }}
      />
      <div
        className="logic-flow-print-text"
        style={{
          fontFamily: "GangwonEdu",
          fontSize: "12px",
          color: "#008000",
          lineHeight: "1.6",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
        }}
        dangerouslySetInnerHTML={{ __html: printHtml }}
      />
    </div>
  );
};

export default LogicFlow;

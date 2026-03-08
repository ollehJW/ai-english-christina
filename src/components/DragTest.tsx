"use client";

import React, { useState, useRef } from "react";

export default function DraggableEditor() {
  // 고정된 영어 문장과 한글 해석 (수정 가능하도록 input)
  const [english, setEnglish] = useState("Oxygen is what it is all about.");
  const [korean, setKorean] = useState("모든 것은 결국 산소에 달려 있다.");

  // 드래그 가능한 요소들 (mock 데이터)
  const [elements, setElements] = useState([
    { id: "grammar1", text: "(불안정한 문장)", top: 200, left: 50, zIndex: 1 },
    { id: "S", text: "S", top: 250, left: 100, zIndex: 2 },
    { id: "V", text: "V", top: 250, left: 130, zIndex: 2 },
    { id: "C", text: "C", top: 250, left: 160, zIndex: 2 },
  ]);

  const [selectedId, setSelectedId] = useState(null);
  const [draggingId, setDraggingId] = useState(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  // 클립보드: 복사한 엘리먼트 데이터를 저장할 곳
  const [clipboard, setClipboard] = useState(null);

  const containerRef = useRef(null);

  const onMouseDown = (e, id) => {
    const element = elements.find((el) => el.id === id);
    if (element) {
      setSelectedId(id);
      setDraggingId(id);
      const rect = containerRef.current.getBoundingClientRect();
      const offsetX = e.clientX - rect.left - element.left;
      const offsetY = e.clientY - rect.top - element.top;
      setOffset({ x: offsetX, y: offsetY });
    }
  };

  const onMouseMove = (e) => {
    if (draggingId) {
      const rect = containerRef.current.getBoundingClientRect();
      const newLeft = e.clientX - rect.left - offset.x;
      const newTop = e.clientY - rect.top - offset.y;
      setElements((prev) =>
        prev.map((el) =>
          el.id === draggingId ? { ...el, left: newLeft, top: newTop } : el
        )
      );
    }
  };

  const onMouseUp = () => {
    setDraggingId(null);
  };

  const changeZIndex = (id, newZIndex) => {
    setElements((prev) =>
      prev.map((el) =>
        el.id === id ? { ...el, zIndex: Number(newZIndex) } : el
      )
    );
  };

  const handleCopy = () => {
    if (selectedId) {
      const target = elements.find((el) => el.id === selectedId);
      if (target) {
        setClipboard({ ...target });
      }
    }
  };

  const handlePaste = () => {
    if (clipboard) {
      const newId = clipboard.id + "_" + Date.now();
      const newElement = {
        ...clipboard,
        id: newId,
        left: clipboard.left + 20,
        top: clipboard.top + 20,
      };
      setElements((prev) => [...prev, newElement]);
      setSelectedId(newId);
    }
  };

  return (
    <div>
      <h2>문장 편집기 예시</h2>
      <div style={{ marginBottom: "10px" }}>
        <label>English: </label>
        <input
          value={english}
          onChange={(e) => setEnglish(e.target.value)}
          style={{ width: "300px" }}
        />
      </div>
      <div style={{ marginBottom: "10px" }}>
        <label>Korean: </label>
        <input
          value={korean}
          onChange={(e) => setKorean(e.target.value)}
          style={{ width: "300px" }}
        />
      </div>

      <div
        ref={containerRef}
        style={{
          position: "relative",
          width: "600px",
          height: "400px",
          border: "1px solid #ccc",
          overflow: "hidden",
          marginTop: "20px",
        }}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
      >
        {/* 고정된 영어 문장/한국어 해석 */}
        <div style={{ position: "absolute", top: 50, left: 50 }}>
          <p>
            <strong>English Sentence:</strong> {english}
          </p>
          <p>
            <strong>Korean Translation:</strong> {korean}
          </p>
        </div>

        {/* 드래그 가능한 요소들 */}
        {elements.map((el) => (
          <div
            key={el.id}
            style={{
              position: "absolute",
              top: el.top,
              left: el.left,
              zIndex: el.zIndex,
              background: "#fff",
              border: "0.1px solid gray",
              cursor: "move",
              width: "60px",
              height: "30px",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              fontSize: "12px",
            }}
            onMouseDown={(e) => onMouseDown(e, el.id)}
          >
            {el.text}
          </div>
        ))}

        {/* 선택된 요소에 대한 z-index 조정 및 복사/붙여넣기 메뉴 */}
        {selectedId && (
          <div
            style={{
              position: "absolute",
              top: 10,
              right: 10,
              background: "white",
              border: "1px solid #ccc",
              padding: "10px",
            }}
          >
            <div style={{ marginBottom: "5px" }}>
              <label>z-index: </label>
              <select
                value={elements.find((el) => el.id === selectedId)?.zIndex || 1}
                onChange={(e) => changeZIndex(selectedId, e.target.value)}
              >
                <option value="999">999</option>
                <option value="10">10</option>
                <option value="2">2</option>
                <option value="1">1</option>
                <option value="0">0</option>
                <option value="-1">-1</option> {/* 맨 바닥 레벨 */}
              </select>
            </div>
            <div>
              <button onClick={handleCopy}>Copy</button>
              <button onClick={handlePaste} disabled={!clipboard}>
                Paste
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

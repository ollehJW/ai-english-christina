"use client";

import { useState } from "react";
import JSONRenderer from "@/components/JSONRenderer";
import FutureMarket from "@/components/FutureMarket";

export default function Home() {
  const [showJSON, setShowJSON] = useState(true);

  return (
    <div className="container mx-auto p-4">
      <button
        onClick={() => setShowJSON(!showJSON)}
        className="mb-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
      >
        Switch to {showJSON ? "Future Market" : "JSON Renderer"}
      </button>
      {showJSON ? <JSONRenderer /> : <FutureMarket />}
    </div>
  );
}

"use client";

import { useState } from "react";
import { Input, Button } from "@/components/ui";
import { toast } from "@/hooks/use-toast";
import { jsonParser } from "@/lib/jsonParser";
import { prompts } from "@/constants/propmts";
import { removeQuotes } from "@/lib/removeQuoutes";

export default function ChatInputComponent() {
  const [inputText, setInputText] = useState("");
  const [response, setResponse] = useState("");

  const handleSendRequest = async () => {
    console.log("Called?");

    if (!inputText) {
      toast({ title: "Please enter text before sending" });

      return;
    }

    try {
      const apiResponse = await fetch("/api/openai", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: removeQuotes(inputText),
          assistantContent: prompts.basic + prompts.version2,
        }),
      });

      const data = await apiResponse.json();

      if (apiResponse.ok) {
        console.log(data.result);

        const a = jsonParser(data.result);

        // console.log(a);

        setResponse(data.result);
      } else {
        toast({ title: "Failed to fetch response from OpenAI API" });
      }
    } catch (error) {
      toast({ title: "Error occurred while sending request" });
    }
  };

  const 한글_해석_매칭 = async () => {
    console.log("한글_해석_매칭 Called?");

    if (!inputText) {
      toast({ title: "Please enter text before sending" });

      return;
    }

    try {
      const apiResponse = await fetch("/api/openai", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: removeQuotes(inputText),
          assistantContent: prompts.basic + prompts.한글_해석_매칭,
        }),
      });

      const data = await apiResponse.json();

      if (apiResponse.ok) {
        console.log(data.result);

        const a = jsonParser(data.result);

        console.log(a);

        console.log(JSON.parse(a));

        setResponse(data.result);
      } else {
        toast({ title: "Failed to fetch response from OpenAI API" });
      }
    } catch (error) {
      console.log(error);
      toast({ title: "Error occurred while sending request" });
    }
  };

  const 유의어_반의어 = async () => {
    console.log("Called?");
    console.log(prompts.유의어_반의어);

    if (!inputText) {
      toast({ title: "Please enter text before sending" });

      return;
    }

    try {
      const apiResponse = await fetch("/api/openai", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: removeQuotes(inputText),
          assistantContent: prompts.유의어_반의어,
        }),
      });

      const data = await apiResponse.json();

      if (apiResponse.ok) {
        console.log(data.result);

        const a = jsonParser(data.result);

        console.log(a);

        console.log(JSON.parse(a));

        setResponse(data.result);
      } else {
        toast({ title: "Failed to fetch response from OpenAI API" });
      }
    } catch (error) {
      console.log(error);
      toast({ title: "Error occurred while sending request" });
    }
  };

  return (
    <div className="flex flex-col items-center p-4">
      <Input
        type="text"
        placeholder="Enter your question here"
        value={inputText}
        onChange={(e) => setInputText(e.target.value)}
        className="max-w-full mb-4 h-[500px]"
      />
      <Button onClick={handleSendRequest}>1. 문장 분석</Button>
      <Button onClick={한글_해석_매칭}>2. 한글 해석 매칭</Button>
      <Button onClick={유의어_반의어}>3. 유의어 / 반의어</Button>
      {/* <Button onClick={handleSendRequest2}>2. 한글 해석 매칭</Button> */}
      {/* <Button onClick={handleSendRequest2}>2. 한글 해석 매칭</Button> */}

      {response && (
        <div className="mt-4 p-4 bg-gray-100 rounded-md">
          <strong>Response:</strong> {response}
        </div>
      )}
    </div>
  );
}

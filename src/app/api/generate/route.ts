import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { text, apiKey: clientApiKey } = await req.json();

    // Prioritize client-provided API key, fall back to environment variable
    const apiKey = clientApiKey || process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Gemini API key is required. Please configure it in your settings or set it in your environment variables." },
        { status: 400 }
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    
    // Using gemini-1.5-flash as the default since it's robust, fast, and has excellent JSON schema support
    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            title: {
              type: "string",
              description: "The main descriptive title for the Study Handbook based on the provided notes.",
            },
            summary: {
              type: "string",
              description: "An overall summary section synthesising the key themes of the notes.",
            },
            chapters: {
              type: "array",
              description: "The study notes divided into logical, structured chapters or modules.",
              items: {
                type: "object",
                properties: {
                  title: {
                    type: "string",
                    description: "Title of the chapter/module.",
                  },
                  content: {
                    type: "string",
                    description: "Detailed summary text of the chapter. Bold key terms using double asterisks: **key term**.",
                  },
                  keyTerms: {
                    type: "array",
                    description: "Important terms introduced or explained in this chapter.",
                    items: {
                      type: "object",
                      properties: {
                        term: { type: "string", description: "The key term itself." },
                        definition: { type: "string", description: "Definition or explanation of the term." }
                      },
                      required: ["term", "definition"]
                    }
                  }
                },
                required: ["title", "content", "keyTerms"]
              }
            },
            quiz: {
              type: "array",
              description: "Exactly 5 practice quiz questions based on the material.",
              items: {
                type: "object",
                properties: {
                  question: { type: "string", description: "The question text." },
                  options: {
                    type: "array",
                    items: { type: "string" },
                    description: "Exactly 4 multiple choice options."
                  },
                  correctOptionIndex: {
                    type: "integer",
                    description: "The 0-indexed index of the correct option (0 to 3)."
                  },
                  explanation: {
                    type: "string",
                    description: "Explanation of why the correct option is right and others are incorrect."
                  }
                },
                required: ["question", "options", "correctOptionIndex", "explanation"]
              }
            }
          },
          required: ["title", "summary", "chapters", "quiz"]
        } as any
      }
    });

    const prompt = `Analyze the following raw study notes or document and generate a structured "Study Handbook". 
Extract core concepts, organize them into logical chapters, bold key terms using **key term** in the chapter content, compile a list of these key terms with their definitions for each chapter, and generate exactly 5 multiple choice questions with explanations.

Here are the notes:
---
${text}
---`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const responseText = response.text();

    // Parse to ensure it is valid JSON before returning
    const handbookData = JSON.parse(responseText);

    return NextResponse.json({ data: handbookData });
  } catch (error: any) {
    console.error("Error generating study handbook:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to generate study handbook. Please check your API key and input text." },
      { status: 500 }
    );
  }
}

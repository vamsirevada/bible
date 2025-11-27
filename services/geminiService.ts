import { GoogleGenAI, Type } from "@google/genai";
import { ChapterContent, Verse } from '../types';

// Cache to prevent hitting API for same chapter multiple times in a session
const chapterCache = new Map<string, ChapterContent>();

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function fetchChapter(
  bookName: string,
  chapterNumber: number,
  language: string
): Promise<ChapterContent> {
  const cacheKey = `${bookName}-${chapterNumber}-${language}`;
  if (chapterCache.has(cacheKey)) {
    return chapterCache.get(cacheKey)!;
  }

  const systemInstruction = `You are a strict Biblical database. 
  Return the exact verses for the requested Book and Chapter in the requested Language.
  Do not add commentary. Do not summarize. Return valid JSON only.`;

  const prompt = `Full text of ${bookName} Chapter ${chapterNumber} in ${language} language.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            verses: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  number: { type: Type.INTEGER },
                  text: { type: Type.STRING }
                }
              }
            }
          }
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("No data returned");

    const data = JSON.parse(jsonText) as { verses: Verse[] };
    
    const result: ChapterContent = {
      bookId: bookName,
      chapterNumber,
      verses: data.verses,
      language
    };

    chapterCache.set(cacheKey, result);
    return result;

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
}

export async function searchBible(query: string, language: string): Promise<Verse[]> {
  const systemInstruction = `You are a Bible search engine. 
  Find the most relevant verses for the user's query.
  If the query is a topic (e.g., "Love"), find verses about it.
  If it's a specific reference, return that.
  Language: ${language}.
  Return max 10 results.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Search query: "${query}"`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            results: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  book: { type: Type.STRING },
                  chapter: { type: Type.INTEGER },
                  verse: { type: Type.INTEGER },
                  text: { type: Type.STRING }
                }
              }
            }
          }
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) return [];

    const data = JSON.parse(jsonText);
    
    return data.results.map((r: any) => ({
      number: r.verse,
      text: `${r.text} (${r.book} ${r.chapter}:${r.verse})`
    }));

  } catch (error) {
    console.error("Search Error:", error);
    return [];
  }
}

export async function generateVerseImage(verseText: string): Promise<string | null> {
  // Using gemini-2.5-flash-image for image generation as per requirements
  const model = 'gemini-2.5-flash-image';
  const prompt = `Create a high-quality, 3D Pixar-style animation movie scene representing this bible verse: "${verseText}". 
  The style should be cute, colorful, friendly, with soft lighting and expressive characters suitable for all ages. No text in the image.`;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1"
        }
      }
    });

    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
    }
    return null;
  } catch (error) {
    console.error("Image Generation Error:", error);
    throw error;
  }
}
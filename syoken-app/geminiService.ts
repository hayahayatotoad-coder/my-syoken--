
import { GoogleGenAI, Type } from "@google/genai";
import { ObservationLog } from "../types";

export const getSubjectUnitsFromAI = async (
  grade: string, 
  subjectPublishers: Record<string, string>
): Promise<Record<string, string[]>> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const context = Object.entries(subjectPublishers)
    .map(([sub, pub]) => `・${sub}: ${pub || '標準的なもの'}`)
    .join('\n');

  const prompt = `あなたは日本の小学校教育課程と各社の教科書内容に精通したエキスパートです。
対象学年：${grade}
各教科の教科書会社：
${context}
JSONフォーマットのみで正確な単元名のリストを出力してください。`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            results: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  subject: { type: Type.STRING },
                  units: { type: Type.ARRAY, items: { type: Type.STRING } }
                },
                required: ["subject", "units"]
              }
            }
          },
          required: ["results"]
        }
      }
    });
    const parsed = JSON.parse(response.text || "{}");
    const result: Record<string, string[]> = {};
    if (parsed.results) {
      parsed.results.forEach((item: any) => { result[item.subject] = item.units; });
    }
    return result;
  } catch (error) { throw new Error("単元の取得に失敗しました。"); }
};

export const generateShokenSummary = async (
  studentName: string, 
  logs: ObservationLog[], 
  customInstruction: string
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const logContext = logs.map(log => 
    `・[${log.category}${log.subjectName ? ` - ${log.subjectName}` : ''}${log.unitName ? ` (${log.unitName})` : ''}] ${log.content}`
  ).join('\n');

  const prompt = `あなたは小学校の教員です。以下の記録を元に、通知表（あゆみ）の所見案を作成してください。
対象：${studentName}
記録内容：
${logContext}

【作成ルール】
1. 約200文字の1つの文章にすること。
2. 徹底的に肯定的な表現を使い、本人の良さを強調する。
3. 学習面と生活面を自然に繋げる。
4. カスタム指示：${customInstruction || "特になし"}

日本語の文章のみを出力してください。`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: { temperature: 0.8 }
    });
    return response.text || "生成に失敗しました。";
  } catch (error) { throw new Error("生成中にエラーが発生しました。"); }
};

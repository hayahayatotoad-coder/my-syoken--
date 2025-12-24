
import { GoogleGenAI, Type } from "@google/genai";
import { ObservationLog } from "../types";

export const getSubjectUnitsFromAI = async (
  grade: string, 
  subjectPublishers: Record<string, string>
): Promise<Record<string, string[]>> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const context = Object.entries(subjectPublishers)
    .filter(([_, pub]) => pub !== '')
    .map(([sub, pub]) => `・${sub}: ${pub}`)
    .join('\n');

  const prompt = `あなたは日本の小学校教育課程のエキスパートです。
対象学年：${grade}
教科書会社：
${context}

各教科の主要な単元名リストをJSON形式で出力してください。
日本の学習指導要領に基づき、一般的かつ正確な単元名にしてください。`;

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
  } catch (error) { 
    console.error(error);
    throw new Error("単元の取得に失敗しました。"); 
  }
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

  const prompt = `あなたは小学校の担任教師です。以下の「看取りの記録」を元に、通知表（あゆみ）の所見案を作成してください。

対象：${studentName}
看取りの記録：
${logContext}

【作成ルール】
1. 200文字程度の1つの段落にまとめる。
2. 徹底的に肯定的な表現を使い、児童の良さを具体的に記述する。
3. 学習面と生活面を違和感なくつなげる。
4. カスタム指示：${customInstruction}

出力は所見の文章のみとしてください。`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: { temperature: 0.8 }
    });
    return response.text || "生成に失敗しました。";
  } catch (error) { 
    console.error(error);
    throw new Error("生成中にエラーが発生しました。"); 
  }
};

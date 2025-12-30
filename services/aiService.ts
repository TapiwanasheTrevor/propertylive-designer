
import { GoogleGenAI, Type } from "@google/genai";
import { DesignState, AISuggestion } from "../types";

// Always create GoogleGenAI instance right before the API call to ensure use of correct API key from environment
export async function getDesignFeedback(state: DesignState): Promise<AISuggestion[]> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `
    Analyze this house plan and provide architectural feedback for the African market (consider climate, building codes, and efficiency).
    Design Data:
    - Rooms: ${JSON.stringify(state.rooms.map(r => ({ type: r.type, area: (r.width * r.height / 400).toFixed(2) + 'm2' })))}
    - Finish Tier: ${state.finishTier}
    
    Provide 3-5 actionable suggestions in JSON format.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              category: { type: Type.STRING },
              suggestion: { type: Type.STRING },
              impact: { type: Type.STRING }
            },
            required: ["category", "suggestion", "impact"]
          }
        }
      }
    });

    // Access text as a property, not a method
    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("AI Error:", error);
    return [];
  }
}

export async function getCostOptimization(state: DesignState): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `
    Act as an expert Quantity Surveyor. 
    Analyze this house design: ${JSON.stringify(state.rooms)}
    Suggest 3 ways to optimize construction costs for a ${state.finishTier} finish in ${state.region}.
    Keep it concise.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: prompt,
    });
    // Access text as a property, not a method
    return response.text || "No optimizations found.";
  } catch (error) {
    console.error("AI Error:", error);
    return "Error fetching optimizations.";
  }
}

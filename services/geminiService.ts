
import { GoogleGenAI } from "@google/genai";

// Initialize the Gemini API client using the environment variable API_KEY.
// Always use the named parameter and do not provide fallbacks or UI for the key.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getTravelAdvice = async (prompt: string) => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: "You are a helpful travel assistant for DjiB Taxi in Djibouti. Provide concise, friendly advice about local landmarks, travel times, and culture. Use emojis where appropriate.",
      }
    });
    // The .text property is used to access the generated content.
    return response.text || "I'm having trouble connecting right now. How can I help you with your ride?";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Sorry, I couldn't process that request.";
  }
};

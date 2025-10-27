
import { GoogleGenAI, Modality, Type } from "@google/genai";
import type { GenerateContentResponse } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

export const editImageWithText = async (
  base64ImageData: string,
  mimeType: string,
  prompt: string
): Promise<string> => {
  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64ImageData,
              mimeType: mimeType,
            },
          },
          {
            text: prompt,
          },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return part.inlineData.data;
      }
    }
    throw new Error("No image data found in the response.");
  } catch (error) {
    console.error("Error editing image:", error);
    throw new Error("Failed to edit the image. Please try again.");
  }
};

export const generateImageCaptions = async (
  base64ImageData: string,
  mimeType: string
): Promise<string[]> => {
  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64ImageData,
              mimeType: mimeType,
            },
          },
          {
            text: "Analyze this image and generate exactly 5 funny, witty, or clever meme captions. The captions should be short, punchy, and in all capital letters.",
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            captions: {
              type: Type.ARRAY,
              description: "An array of 5 meme captions.",
              items: {
                type: Type.STRING,
              },
            },
          },
          required: ["captions"],
        },
      },
    });

    const text = response.text.trim();
    const parsedResponse = JSON.parse(text);

    if (parsedResponse.captions && Array.isArray(parsedResponse.captions)) {
      return parsedResponse.captions;
    }
    throw new Error("Invalid caption format in response.");
  } catch (error) {
    console.error("Error generating captions:", error);
    if (error instanceof Error) {
        throw new Error(`Failed to generate captions: ${error.message}`);
    }
    throw new Error("An unknown error occurred while generating captions.");
  }
};

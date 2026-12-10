import { GoogleGenAI } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY || '';
export const ai = new GoogleGenAI({ apiKey });

type EmbeddingTask = 'RETRIEVAL_QUERY' | 'RETRIEVAL_DOCUMENT';

export async function generateEmbedding(
  text: string,
  taskType: EmbeddingTask = 'RETRIEVAL_DOCUMENT',
): Promise<number[]> {
  try {
    const response = await ai.models.embedContent({
      model: 'gemini-embedding-001',
      contents: text,
      config: {
        taskType,
        outputDimensionality: 768,
      },
    });

    const values = response.embeddings?.[0]?.values;
    if (values) {
      return values;
    }
    throw new Error('Failed to generate embedding vector');
  } catch (error) {
    console.error('Embedding generation error:', error);
    throw error;
  }
}

import { GoogleGenAI, Type } from "@google/genai";

// Initialize the GoogleGenAI client using process.env.API_KEY as required.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateSmartReport = async (salesData: any, stockData: any) => {
  if (!process.env.API_KEY) return "Erro: Chave de API não configurada.";

  const prompt = `
    Analise os seguintes dados de uma farmácia localizada em Moçambique e forneça um resumo executivo extremamente curto, direto e profissional (máximo 4 parágrafos).
    
    Dados de Vendas (últimas 24h, em Meticais MT): ${JSON.stringify(salesData)}
    Estado de Stock (críticos): ${JSON.stringify(stockData)}
    
    Por favor, inclua:
    1. Resumo do volume em MT.
    2. Produtos mais vendidos.
    3. Alertas de ruptura.
    4. Sugestão estratégica local (sazonalidade Moçambique).
    
    Responda em Português de Moçambique/Portugal. Seja robusto e inteligente.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text || "Análise indisponível no momento.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Falha na conexão com o servidor de IA. Tente novamente.";
  }
};

export const analyzeInvoice = async (base64Data: string, mimeType: string) => {
  if (!process.env.API_KEY) throw new Error("API Key missing");

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType
            }
          },
          {
            text: "Extraia os itens desta fatura. Retorne apenas o JSON no esquema solicitado."
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            products: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  nome: { type: Type.STRING },
                  codigo_barras: { type: Type.STRING },
                  categoria: { type: Type.STRING },
                  preco_custo: { type: Type.NUMBER },
                  preco_venda: { type: Type.NUMBER },
                  quantidade: { type: Type.NUMBER }
                },
                required: ["nome", "preco_custo", "quantidade"]
              }
            }
          }
        }
      }
    });

    const jsonStr = response.text || '{"products": []}';
    const json = JSON.parse(jsonStr);
    return json.products || [];
  } catch (error) {
    console.error("Invoice Analysis Error:", error);
    return [];
  }
};

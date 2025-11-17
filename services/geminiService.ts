
import { GoogleGenAI, Type } from "@google/genai";
import type { ParsedTransaction, Transaction } from "../types";

// Fix: Removed unnecessary 'as string' type assertion to align with guidelines.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const processTransaction = async (text: string): Promise<ParsedTransaction | null> => {
  if (!text.trim()) {
    return null;
  }
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `O texto da transação é: "${text}". Analise-o e retorne os detalhes.`,
      config: {
        responseMimeType: "application/json",
        systemInstruction: "Você é um assistente de finanças pessoais especialista. Sua tarefa é extrair informações de transações de um texto fornecido pelo usuário. Responda apenas com o objeto JSON especificado no schema.",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            type: { type: Type.STRING, enum: ['INCOME', 'EXPENSE'], description: "O tipo de transação." },
            amount: { type: Type.NUMBER, description: "O valor da transação, como um número." },
            description: { type: Type.STRING, description: "Uma breve descrição da transação." },
            category: { type: Type.STRING, enum: ['Alimentação', 'Transporte', 'Salário', 'Moradia', 'Lazer', 'Saúde', 'Educação', 'Outros'], description: "A categoria da transação." }
          },
          required: ['type', 'amount', 'description', 'category']
        },
      },
    });
    
    const jsonString = response.text.trim();
    const parsed = JSON.parse(jsonString);

    if (parsed.amount && parsed.category && parsed.description && parsed.type) {
        return parsed as ParsedTransaction;
    }

    return null;

  } catch (error) {
    console.error("Error processing transaction with Gemini:", error);
    return null;
  }
};

export const getFinancialAdvice = async (transactions: Transaction[], inquiry: string): Promise<string> => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentTransactions = transactions.filter(t => t.date > thirtyDaysAgo);
    
    const totalIncome = recentTransactions
        .filter(t => t.type === 'INCOME')
        .reduce((sum, t) => sum + t.amount, 0);

    const totalExpenses = recentTransactions
        .filter(t => t.type === 'EXPENSE')
        .reduce((sum, t) => sum + t.amount, 0);

    const balance = transactions.reduce((bal, t) => bal + (t.type === 'INCOME' ? t.amount : -t.amount), 0);
    
    const transactionListString = recentTransactions
        .slice(0, 10)
        .map(t => `- ${t.type === 'INCOME' ? 'Receita' : 'Despesa'} de R$${t.amount.toFixed(2)} em ${t.category}: ${t.description}`)
        .join('\n');

    const prompt = `
        Aqui está a minha situação financeira atual:
        - Receita Total (últimos 30 dias): R$ ${totalIncome.toFixed(2)}
        - Despesa Total (últimos 30 dias): R$ ${totalExpenses.toFixed(2)}
        - Saldo Total Atual: R$ ${balance.toFixed(2)}

        Aqui estão algumas das minhas últimas transações:
        ${transactionListString || "Nenhuma transação recente."}

        Minha pergunta é: "${inquiry}"

        Com base nessas informações, você acha que eu posso arcar com essa despesa? Forneça uma resposta clara (Sim, Não, ou Talvez) seguida de uma explicação concisa e conselhos práticos.
    `;
    
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                systemInstruction: "Você é um conselheiro financeiro prestativo e cauteloso. Sua tarefa é analisar a situação financeira de um usuário com base em suas receitas, despesas e saldo, e responder se ele pode ou não arcar com um gasto específico. Seja direto e dê conselhos úteis."
            }
        });
        return response.text;
    } catch (error) {
        console.error("Error getting financial advice from Gemini:", error);
        return "Desculpe, não consegui analisar sua situação no momento. Por favor, tente novamente mais tarde.";
    }
};
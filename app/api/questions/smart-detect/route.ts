import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { autoDetectCsvColumns, ColumnMappingConfig } from '@/lib/csv-question-parser';
import { GoogleGenAI } from '@google/genai';

export async function POST(req: Request) {
  const auth = await requireAuth(['educator', 'admin']);
  if ('error' in auth) return auth.error;

  try {
    const { headers, sampleRows, testContext } = await req.json();

    if (!Array.isArray(headers) || headers.length === 0) {
      return NextResponse.json({ error: 'Headers array is required.' }, { status: 400 });
    }

    // 1. Deterministic Heuristic Matcher
    const heuristicResult = autoDetectCsvColumns(headers, sampleRows || []);

    // 2. If Gemini API key is available, enhance with AI reasoning
    let aiEnhanced = false;
    let aiSuggestions: {
      explanation: string;
      confidence: string;
      missingHandling: Record<string, string>;
    } | null = null;
    let finalMapping: ColumnMappingConfig = { ...heuristicResult.mapping };

    if (process.env.GEMINI_API_KEY) {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const prompt = `You are a database and data-import specialist for an educational testing platform.
Analyze this CSV schema and sample rows for imported quiz questions.

Headers in CSV:
${JSON.stringify(headers, null, 2)}

Sample Rows (up to 3):
${JSON.stringify((sampleRows || []).slice(0, 3), null, 2)}

Target Database Fields:
- question_text (required: string prompt of the question)
- question_type (optional: 'single_choice', 'multiple_choice', 'multiple_true_false', 'matching', 'ordering')
- option_columns (optional: array of exact column names for choices e.g. ["Option A", "Option B", "Option C", "Option D"] or null)
- options_single_column (optional: column name if all choices are in one column separated by delimiter, or null)
- correct_answer (required: column name holding the answer key or letter A, B, C, D)
- explanation (optional: column name holding explanation or rationale, or null)
- points (optional: column name holding points/weight, or null)
- difficulty (optional: column name holding difficulty, or null)
- category (optional: column name holding category or topic, or null)
- tags (optional: column name holding tags, or null)

Current Heuristic Mapping:
${JSON.stringify(heuristicResult.mapping, null, 2)}

Missing Database Fields detected:
${JSON.stringify(heuristicResult.missingDatabaseFields.map(m => m.field), null, 2)}

Return a strict JSON object with:
{
  "mapping": {
    "question_text": string or null,
    "question_type": string or null,
    "option_columns": string[] or null,
    "options_single_column": string or null,
    "correct_answer": string or null,
    "explanation": string or null,
    "points": string or null,
    "difficulty": string or null,
    "category": string or null,
    "tags": string or null
  },
  "missingHandling": {
    "<field_name>": "Human-friendly suggestion for how to handle this missing field (e.g. default values or auto-inference advice)"
  },
  "confidence": "high" | "medium" | "low",
  "explanation": "Brief 1-2 sentence overview of the detected structure and recommended handling"
}`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: prompt,
          config: {
            responseMimeType: 'application/json'
          }
        });

        if (response.text) {
          const parsedAi = JSON.parse(response.text);
          if (parsedAi.mapping) {
            // Merge AI mapping with heuristic where heuristic was missing
            finalMapping = {
              question_text: parsedAi.mapping.question_text || finalMapping.question_text,
              question_type: parsedAi.mapping.question_type || finalMapping.question_type,
              option_columns: parsedAi.mapping.option_columns || finalMapping.option_columns,
              options_single_column: parsedAi.mapping.options_single_column || finalMapping.options_single_column,
              correct_answer: parsedAi.mapping.correct_answer || finalMapping.correct_answer,
              explanation: parsedAi.mapping.explanation || finalMapping.explanation,
              points: parsedAi.mapping.points || finalMapping.points,
              difficulty: parsedAi.mapping.difficulty || finalMapping.difficulty,
              category: parsedAi.mapping.category || finalMapping.category,
              tags: parsedAi.mapping.tags || finalMapping.tags
            };
            aiSuggestions = {
              explanation: parsedAi.explanation || 'Analyzed with Gemini 3.8 Flash',
              confidence: parsedAi.confidence || 'high',
              missingHandling: parsedAi.missingHandling || {}
            };
            aiEnhanced = true;
          }
        }
      } catch (aiErr) {
        console.warn('Gemini smart column detection error (falling back to heuristic):', aiErr);
      }
    }

    return NextResponse.json({
      success: true,
      headers,
      mapping: finalMapping,
      heuristicMapping: heuristicResult.mapping,
      missingDatabaseFields: heuristicResult.missingDatabaseFields,
      detectedFormat: heuristicResult.detectedFormat,
      aiEnhanced,
      aiSuggestions
    });
  } catch (error: any) {
    console.error('Smart detect error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to detect columns' }, { status: 500 });
  }
}

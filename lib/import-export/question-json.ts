// lib/import-export/question-json.ts — JSON parser, validator, and exporter for questions
import { Question } from '@/lib/types';
import { validateAndFormatQuestion } from '@/lib/validation/question';
import { ParseResult, ParsedQuestionItem } from './question-csv';

export function parseQuestionsFromJSON(jsonString: string, defaultCategory = 'Technology Basics'): ParseResult {
  let parsedJson: any;
  try {
    parsedJson = JSON.parse(jsonString);
  } catch (err: any) {
    return {
      total: 1,
      validCount: 0,
      errorCount: 1,
      items: [
        {
          index: 1,
          raw: { input: jsonString.slice(0, 100) },
          isValid: false,
          errors: [`Invalid JSON syntax: ${err?.message || 'Syntax error'}`]
        }
      ]
    };
  }

  // Handle both array `[ ... ]` and wrapper object `{ questions: [ ... ] }`
  let questionList: any[] = [];
  if (Array.isArray(parsedJson)) {
    questionList = parsedJson;
  } else if (parsedJson && typeof parsedJson === 'object' && Array.isArray(parsedJson.questions)) {
    questionList = parsedJson.questions;
  } else if (parsedJson && typeof parsedJson === 'object') {
    // Single question object
    questionList = [parsedJson];
  }

  const items: ParsedQuestionItem[] = [];

  questionList.forEach((rawQ, idx) => {
    const errors: string[] = [];
    if (!rawQ || typeof rawQ !== 'object') {
      items.push({
        index: idx + 1,
        raw: { text: String(rawQ) },
        isValid: false,
        errors: ['Question item must be a JSON object.']
      });
      return;
    }

    const mergedInput = {
      ...rawQ,
      category: rawQ.category || defaultCategory
    };

    const validation = validateAndFormatQuestion(mergedInput);
    if (validation.error || !validation.payload) {
      errors.push(validation.error || 'Invalid question format');
    }

    items.push({
      index: idx + 1,
      raw: rawQ,
      parsed: validation.payload,
      isValid: errors.length === 0,
      errors
    });
  });

  const validCount = items.filter(i => i.isValid).length;
  return {
    total: items.length,
    validCount,
    errorCount: items.length - validCount,
    items
  };
}

export function exportQuestionsToJSON(questions: Question[] | any[]): string {
  // Clean internal MongoDB metadata for clean export
  const cleaned = questions.map(q => {
    const { _id, createdAt, updatedAt, __v, ...rest } = q;
    return rest;
  });
  return JSON.stringify(cleaned, null, 2);
}

export function getSampleJSONTemplate(): string {
  const sample = [
    {
      question_text: "What does CPU stand for?",
      question_type: "single_choice",
      category: "Computer Science",
      points: 1,
      options: [
        "Central Processing Unit",
        "Central Performance Unit",
        "Core Processing Utility",
        "Control Processing Unit"
      ],
      correct_answer: [
        "Central Processing Unit"
      ],
      explanation: "The Central Processing Unit is the primary component of a computer that executes instructions.",
      image_url: ""
    },
    {
      question_text: "Which of the following are valid HTTP methods?",
      question_type: "multiple_choice",
      category: "Web Development",
      points: 2,
      options: [
        "GET",
        "POST",
        "FETCH",
        "DELETE",
        "PUSH"
      ],
      correct_answer: [
        "GET",
        "POST",
        "DELETE"
      ],
      explanation: "GET, POST, and DELETE are official RFC HTTP methods. FETCH and PUSH are client APIs or git concepts.",
      image_url: ""
    },
    {
      question_text: "Match the relational database term with its definition:",
      question_type: "matching",
      category: "Databases",
      points: 2,
      matching_pairs: [
        { sideA: "Primary Key", sideB: "Unique record identifier" },
        { sideA: "Foreign Key", sideB: "Cross-table reference constraint" },
        { sideA: "Index", sideB: "Data structure for fast retrieval" },
        { sideA: "View", sideB: "Virtual query projection" }
      ],
      explanation: "Relational integrity relies on primary keys and foreign keys.",
      image_url: ""
    },
    {
      question_text: "Click on the primary microchip processor socket in the diagram:",
      question_type: "hotspot",
      category: "Hardware",
      points: 3,
      image_url: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=80",
      zones: [
        {
          id: "zone_cpu",
          label: "Processor Socket",
          x: 35,
          y: 25,
          width: 30,
          height: 35,
          isCorrect: true
        },
        {
          id: "zone_ram",
          label: "Memory Slots",
          x: 75,
          y: 20,
          width: 15,
          height: 50,
          isCorrect: false
        }
      ],
      explanation: "The CPU socket sits at the center of the motherboard.",
      options: [],
      correct_answer: []
    }
  ];

  return JSON.stringify(sample, null, 2);
}

export function downloadQuestionsAsJSON(questions: any[], filename = 'questions.json') {
  if (typeof window === 'undefined') return;
  const jsonContent = exportQuestionsToJSON(questions);
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

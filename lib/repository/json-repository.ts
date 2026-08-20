import fs from 'fs';
import path from 'path';
import { Question } from '../types';
import { QuestionRepository, LevelSummary } from './index';

export class JsonQuestionRepository implements QuestionRepository {
  private getLevelFilePath(levelId: string): string {
    return path.join(process.cwd(), 'data', `${levelId}.json`);
  }

  async getQuestions(): Promise<Question[]> {
    // This is less useful when dynamically scanning, returning level 1 by default
    return this.getQuestionsByLevel('level1_gm_1');
  }

  async getQuestionsByLevel(levelId: string): Promise<Question[]> {
    const filePath = this.getLevelFilePath(levelId);
    if (!fs.existsSync(filePath)) {
      return [];
    }
    const content = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(content) as Question[];
  }

  async getQuestionsByCategory(category: string): Promise<Question[]> {
    const all = await this.getQuestions();
    return all.filter((q) => q.category === category);
  }

  async listLevels(): Promise<LevelSummary[]> {
    const dataDir = path.join(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      return [];
    }
    
    const files = fs.readdirSync(dataDir);
    const jsonFiles = files.filter(f => f.match(/^level\d+_gm_\d+\.json$/));
    
    const summaries: LevelSummary[] = [];
    
    const categories = [
      "Technology Basics",
      "Safety and Security",
      "Digital Citizenship",
      "Information Management",
      "Content Creation",
      "Communication",
      "Collaboration"
    ];
    
    for (const filename of jsonFiles) {
      const levelId = path.basename(filename, '.json');
      const content = fs.readFileSync(path.join(dataDir, filename), 'utf-8');
      const questions = JSON.parse(content) as Question[];
      
      // Formatting name like "Level 1: GM 1"
      const match = levelId.match(/level(\d+)_gm_(\d+)/);
      let name = levelId;
      if (match) {
        name = `Level ${match[1]}: GM ${match[2]}`;
      }
      
      const stats = categories.map(cat => ({
        name: cat,
        count: questions.filter(q => q.category === cat).length
      })).filter(s => s.count > 0); // Only show categories that have questions
      
      summaries.push({
        id: levelId,
        name,
        questionCount: questions.length,
        stats
      });
    }
    
    // Sort logically by level then gm
    return summaries.sort((a, b) => a.name.localeCompare(b.name));
  }
}

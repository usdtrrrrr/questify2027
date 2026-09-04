// lib/repository/results-repository.ts — Results & attempts repository for Quiz and Assessment data
import { ObjectId } from 'mongodb';
import { connectToDatabase } from './db';

export interface AttemptRecord {
  _id: string;
  userId: string;
  levelId: string;
  mode: 'train' | 'test';
  startedAt: Date | string;
  [key: string]: any;
}

export interface ResultRecord {
  attemptId?: string | null;
  mode?: 'train' | 'test' | string;
  userId: string;
  levelId: string;
  totalScore: number;
  maxPossibleScore: number;
  categoryScores?: any;
  questionResults?: any;
  submittedAt?: Date | string;
  [key: string]: any;
}

export class MongoResultsRepository {
  /**
   * Create a new server-side quiz attempt record
   */
  async createAttempt(data: {
    userId?: string | null;
    levelId: string;
    mode: 'train' | 'test';
    startedAt?: Date;
  }): Promise<{ attemptId: string; levelId: string; mode: string }> {
    const { db } = await connectToDatabase();
    const attemptDoc = {
      userId: data.userId || 'anonymous',
      levelId: data.levelId,
      mode: data.mode,
      startedAt: data.startedAt || new Date()
    };

    const insertResult = await db.collection('attempts').insertOne(attemptDoc);
    return {
      attemptId: insertResult.insertedId.toString(),
      levelId: data.levelId,
      mode: data.mode
    };
  }

  /**
   * Retrieve a quiz attempt by ID
   */
  async getAttemptById(attemptId: string | { attemptId?: string; id?: string; _id?: any }): Promise<AttemptRecord | null> {
    if (!attemptId) return null;
    let rawId: string;
    if (typeof attemptId === 'string') {
      rawId = attemptId;
    } else if (typeof attemptId === 'object') {
      rawId = attemptId.attemptId || attemptId.id || (attemptId._id ? attemptId._id.toString() : '');
    } else {
      rawId = String(attemptId);
    }
    const cleanId = rawId.trim();
    if (!cleanId) return null;

    const { db } = await connectToDatabase();

    let query: any;
    if (ObjectId.isValid(cleanId) && cleanId.length === 24) {
      query = { $or: [{ _id: new ObjectId(cleanId) }, { _id: cleanId }] };
    } else {
      query = { _id: cleanId };
    }

    const doc = await db.collection('attempts').findOne(query);
    if (!doc) return null;

    return {
      ...doc,
      _id: doc._id.toString()
    } as AttemptRecord;
  }

  /**
   * Create and persist a graded quiz result
   */
  async createResult(data: ResultRecord): Promise<string | null> {
    const { db } = await connectToDatabase();
    const { _id, ...rest } = data;
    const resultDoc: any = {
      ...rest,
      submittedAt: rest.submittedAt || new Date()
    };

    const insertRes = await db.collection('results').insertOne(resultDoc);
    return insertRes.insertedId.toString();
  }

  /**
   * Fetch result document by ID
   */
  async getResultById(id: string): Promise<any | null> {
    if (!id || !id.trim()) return null;
    const cleanId = id.trim();
    const { db } = await connectToDatabase();

    let query: any = { _id: cleanId };
    if (ObjectId.isValid(cleanId) && cleanId.length === 24) {
      query = { $or: [{ _id: new ObjectId(cleanId) }, { _id: cleanId }] };
    }

    return await db.collection('results').findOne(query);
  }

  /**
   * Retrieve submission results by user
   */
  async getResultsByUser(userId: string, email?: string): Promise<any[]> {
    const { db } = await connectToDatabase();
    const orClauses: any[] = [{ userId }];
    if (email && email !== userId) {
      orClauses.push({ userId: email });
    }

    return await db.collection('results')
      .find(orClauses.length > 1 ? { $or: orClauses } : { userId })
      .sort({ submittedAt: -1 })
      .toArray();
  }
}

export const resultsRepo = new MongoResultsRepository();

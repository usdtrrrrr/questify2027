import { ObjectId } from 'mongodb';
import { connectToDatabase } from './db';
import { UserSummary, UserListResult } from './index';
import { computeAvatarInitials } from '@/lib/utils/avatar';

export { computeAvatarInitials };

function mapUserDocument(user: any): UserSummary {
  const avatarInitials = user.avatarInitials || computeAvatarInitials(user.displayName, user.email);
  return {
    _id: user._id.toString(),
    email: user.email,
    role: user.role || 'user',
    displayName: user.displayName || '',
    avatarInitials,
    gradeLevel: user.gradeLevel || '',
    schoolName: user.schoolName || '',
    subjectSpecialty: user.subjectSpecialty || '',
    bio: user.bio || '',
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

export class MongoUserRepository {
  async getUserById(id: string): Promise<UserSummary | null> {
    const { db } = await connectToDatabase();
    let user: any = null;

    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      try {
        user = await db.collection('users').findOne(
          { _id: new ObjectId(id) },
          { projection: { passwordHash: 0, password: 0 } }
        );
      } catch (e) {}
    }
    if (!user) {
      user = await db.collection('users').findOne(
        { id },
        { projection: { passwordHash: 0, password: 0 } }
      );
    }
    if (!user) return null;

    return mapUserDocument(user);
  }

  async getUserByEmail(email: string): Promise<UserSummary | null> {
    const { db } = await connectToDatabase();
    const cleanEmail = email.trim().toLowerCase();
    const user = await db.collection('users').findOne(
      { email: { $regex: `^${cleanEmail}$`, $options: 'i' } },
      { projection: { passwordHash: 0, password: 0 } }
    );
    if (!user) return null;

    return mapUserDocument(user);
  }

  async getUsersByIds(ids: string[]): Promise<UserSummary[]> {
    const { db } = await connectToDatabase();
    if (!ids || ids.length === 0) return [];

    const objectIds: ObjectId[] = [];
    const stringIds: string[] = [];

    for (const id of ids) {
      if (/^[0-9a-fA-F]{24}$/.test(id)) {
        try {
          objectIds.push(new ObjectId(id));
        } catch (e) {
          stringIds.push(id);
        }
      } else {
        stringIds.push(id);
      }
    }

    const orClauses: any[] = [];
    if (objectIds.length > 0) orClauses.push({ _id: { $in: objectIds } });
    if (stringIds.length > 0) {
      orClauses.push({ id: { $in: stringIds } });
      orClauses.push({ email: { $in: stringIds } });
    }

    if (orClauses.length === 0) return [];

    const users = await db.collection('users')
      .find({ $or: orClauses }, { projection: { passwordHash: 0, password: 0 } })
      .toArray();

    return users.map(mapUserDocument);
  }

  async listUsers(filter?: { search?: string; role?: string }, page = 1, limit = 10): Promise<UserListResult> {
    const { db } = await connectToDatabase();
    const search = filter?.search || '';
    const roleFilter = filter?.role || '';
    const skip = (page - 1) * limit;

    const query: any = {};
    if (search) {
      query.email = { $regex: search, $options: 'i' };
    }
    if (roleFilter && ['user', 'educator', 'admin'].includes(roleFilter)) {
      query.role = roleFilter;
    }

    const [users, total] = await Promise.all([
      db.collection('users')
        .find(query, { projection: { passwordHash: 0, password: 0 } })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
      db.collection('users').countDocuments(query)
    ]);

    const safeUsers: UserSummary[] = users.map(mapUserDocument);

    return {
      users: safeUsers,
      total,
      pages: Math.ceil(total / limit) || 1
    };
  }

  async updateUserRole(id: string, role: string): Promise<boolean> {
    const { db } = await connectToDatabase();
    let query: any;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      query = { _id: new ObjectId(id) };
    } else {
      query = { id };
    }

    const result = await db.collection('users').updateOne(
      query,
      { $set: { role, updatedAt: new Date() } }
    );

    return result.matchedCount > 0 || result.modifiedCount > 0;
  }

  async updateUserProfile(
    identifier: { id?: string; email?: string },
    updates: {
      displayName?: string;
      gradeLevel?: string;
      schoolName?: string;
      subjectSpecialty?: string;
      bio?: string;
    }
  ): Promise<UserSummary | null> {
    const { db } = await connectToDatabase();
    let query: any = null;

    if (identifier.id && /^[0-9a-fA-F]{24}$/.test(identifier.id)) {
      query = { _id: new ObjectId(identifier.id) };
    } else if (identifier.id) {
      query = { id: identifier.id };
    } else if (identifier.email) {
      query = { email: { $regex: `^${identifier.email.trim()}$`, $options: 'i' } };
    }

    if (!query) return null;

    // Fetch the existing user to get email for avatar initials derivation
    const existing = await db.collection('users').findOne(query);
    if (!existing) return null;

    const setFields: any = {
      updatedAt: new Date()
    };

    if (typeof updates.displayName === 'string') {
      const trimmedName = updates.displayName.trim();
      setFields.displayName = trimmedName;
      setFields.avatarInitials = computeAvatarInitials(trimmedName, existing.email);
    }
    if (typeof updates.gradeLevel === 'string') {
      setFields.gradeLevel = updates.gradeLevel.trim();
    }
    if (typeof updates.schoolName === 'string') {
      setFields.schoolName = updates.schoolName.trim();
    }
    if (typeof updates.subjectSpecialty === 'string') {
      setFields.subjectSpecialty = updates.subjectSpecialty.trim();
    }
    if (typeof updates.bio === 'string') {
      setFields.bio = updates.bio.trim();
    }

    const result = await db.collection('users').findOneAndUpdate(
      query,
      { $set: setFields },
      { returnDocument: 'after', projection: { passwordHash: 0, password: 0 } }
    );

    if (!result) return null;
    return mapUserDocument(result);
  }

  async deleteUser(id: string): Promise<boolean> {
    const { db } = await connectToDatabase();
    let query: any;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      query = { _id: new ObjectId(id) };
    } else {
      query = { id };
    }

    const result = await db.collection('users').deleteOne(query);
    return result.deletedCount > 0;
  }

  /**
   * Find raw user document by email (includes passwordHash for auth verification)
   */
  async findByEmail(email: string): Promise<any | null> {
    const { db } = await connectToDatabase();
    const cleanEmail = email.trim().toLowerCase();
    const user = await db.collection('users').findOne({
      email: { $regex: `^${cleanEmail}$`, $options: 'i' }
    });
    return user || null;
  }

  /**
   * Find raw user document by ID (includes passwordHash for password updates)
   */
  async findById(id: string): Promise<any | null> {
    const { db } = await connectToDatabase();
    let user: any = null;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      try {
        user = await db.collection('users').findOne({ _id: new ObjectId(id) });
      } catch (e) {}
    }
    if (!user) {
      user = await db.collection('users').findOne({ id });
    }
    return user || null;
  }

  /**
   * Create a new user account document
   */
  async create(data: {
    email: string;
    passwordHash: string;
    role?: string;
    displayName?: string;
    [key: string]: any;
  }): Promise<any> {
    const { db } = await connectToDatabase();
    const cleanEmail = data.email.trim().toLowerCase();
    const doc = {
      ...data,
      email: cleanEmail,
      passwordHash: data.passwordHash,
      role: data.role || 'user',
      displayName: data.displayName || '',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    const result = await db.collection('users').insertOne(doc);
    return { ...doc, _id: result.insertedId.toString() };
  }

  /**
   * Update password hash for a user by their ID
   */
  async updatePassword(userId: string, passwordHash: string): Promise<boolean> {
    const { db } = await connectToDatabase();
    let query: any = null;
    if (/^[0-9a-fA-F]{24}$/.test(userId)) {
      query = { _id: new ObjectId(userId) };
    } else {
      query = { id: userId };
    }
    const result = await db.collection('users').updateOne(
      query,
      {
        $set: {
          passwordHash,
          updatedAt: new Date()
        }
      }
    );
    return result.matchedCount > 0 || result.modifiedCount > 0;
  }
}

export const userRepo = new MongoUserRepository();


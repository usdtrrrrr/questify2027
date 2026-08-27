import { ObjectId } from 'mongodb';
import { connectToDatabase } from './db';
import { UserSummary, UserListResult } from './index';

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

    return {
      _id: user._id.toString(),
      email: user.email,
      role: user.role,
      createdAt: user.createdAt
    };
  }

  async getUserByEmail(email: string): Promise<UserSummary | null> {
    const { db } = await connectToDatabase();
    const cleanEmail = email.trim().toLowerCase();
    const user = await db.collection('users').findOne(
      { email: { $regex: `^${cleanEmail}$`, $options: 'i' } },
      { projection: { passwordHash: 0, password: 0 } }
    );
    if (!user) return null;

    return {
      _id: user._id.toString(),
      email: user.email,
      role: user.role,
      createdAt: user.createdAt
    };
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

    return users.map(u => ({
      _id: u._id.toString(),
      email: u.email,
      role: u.role,
      createdAt: u.createdAt
    }));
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

    const safeUsers: UserSummary[] = users.map(u => ({
      _id: u._id.toString(),
      email: u.email,
      role: u.role,
      createdAt: u.createdAt
    }));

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
      { $set: { role } }
    );

    return result.matchedCount > 0 || result.modifiedCount > 0;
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
}

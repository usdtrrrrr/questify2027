import { ObjectId } from 'mongodb';
import bcrypt from 'bcryptjs';
import { connectToDatabase } from './db';
import { UserSummary, UserListResult } from './index';
import { computeAvatarInitials } from '@/lib/utils/avatar';

export { computeAvatarInitials };

export function generateLoginCode(): string {
  // 6 characters: 4-5 digits and 1-2 unambiguous uppercase letters (excluding O/0, I/1, L)
  const digits = '23456789';
  const letters = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  
  const numLetters = Math.random() < 0.5 ? 1 : 2;
  const numDigits = 6 - numLetters; // 5 or 4
  
  const chars: string[] = [];
  for (let i = 0; i < numLetters; i++) {
    chars.push(letters.charAt(Math.floor(Math.random() * letters.length)));
  }
  for (let i = 0; i < numDigits; i++) {
    chars.push(digits.charAt(Math.floor(Math.random() * digits.length)));
  }
  
  // Fisher-Yates shuffle to randomly distribute letters and digits
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  
  return chars.join('');
}

function mapUserDocument(user: any): UserSummary {
  const avatarInitials = user.avatarInitials || computeAvatarInitials(user.displayName, user.email);
  const status = (user.status as any) || 'active';
  return {
    _id: user._id.toString(),
    email: user.email,
    username: user.username || '',
    role: user.role || 'user',
    status,
    displayName: user.displayName || '',
    avatarInitials,
    gradeLevel: user.gradeLevel || '',
    schoolName: user.schoolName || '',
    subjectSpecialty: user.subjectSpecialty || '',
    bio: user.bio || '',
    preferredLanguage: user.preferredLanguage || 'en',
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

  async ensureIndexes(): Promise<void> {
    const { db } = await connectToDatabase();
    const col = db.collection('users');
    await col.createIndex({ username: 1 }, { unique: true, background: true, name: 'username_1' });
    await col.createIndex({ email: 1 }, { sparse: true, background: true, name: 'email_1' });
  }

  async getUserByEmail(email: string): Promise<UserSummary | null> {
    const { db } = await connectToDatabase();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return null;
    const projection = { passwordHash: 0, password: 0 };
    let user = await db.collection('users').findOne({ email: cleanEmail }, { projection });
    if (!user) {
      const escaped = cleanEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      user = await db.collection('users').findOne(
        { email: { $regex: `^${escaped}$`, $options: 'i' } },
        { projection }
      );
    }
    if (!user) return null;

    return mapUserDocument(user);
  }

  async getUserByUsername(username: string): Promise<UserSummary | null> {
    const { db } = await connectToDatabase();
    const cleanUsername = username.trim().toLowerCase().replace(/^@/, '');
    if (!cleanUsername) return null;
    const projection = { passwordHash: 0, password: 0 };
    let user = await db.collection('users').findOne({ username: cleanUsername }, { projection });
    if (!user) {
      const escaped = cleanUsername.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      user = await db.collection('users').findOne(
        { username: { $regex: `^${escaped}$`, $options: 'i' } },
        { projection }
      );
    }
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
      orClauses.push({ username: { $in: stringIds } });
    }

    if (orClauses.length === 0) return [];

    const users = await db.collection('users')
      .find({ $or: orClauses }, { projection: { passwordHash: 0, password: 0 } })
      .toArray();

    return users.map(mapUserDocument);
  }

  async listUsers(filter?: { search?: string; role?: string; status?: string }, page = 1, limit = 10): Promise<UserListResult> {
    const { db } = await connectToDatabase();
    const search = filter?.search || '';
    const roleFilter = filter?.role || '';
    const statusFilter = filter?.status || '';
    const skip = (page - 1) * limit;

    const query: any = {};
    if (search) {
      query.$or = [
        { email: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } },
        { displayName: { $regex: search, $options: 'i' } },
        { schoolName: { $regex: search, $options: 'i' } },
        { gradeLevel: { $regex: search, $options: 'i' } }
      ];
    }
    if (roleFilter && ['user', 'educator', 'admin'].includes(roleFilter)) {
      query.role = roleFilter;
    }
    if (statusFilter && ['active', 'suspended', 'inactive'].includes(statusFilter)) {
      if (statusFilter === 'active') {
        const activeCondition = {
          $or: [{ status: 'active' }, { status: { $exists: false } }, { status: null }]
        };
        if (query.$or) {
          query.$and = [{ $or: query.$or }, activeCondition];
          delete query.$or;
        } else {
          query.$or = activeCondition.$or;
        }
      } else {
        query.status = statusFilter;
      }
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

  async updateUserStatus(id: string, status: string): Promise<boolean> {
    const { db } = await connectToDatabase();
    let query: any;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      query = { _id: new ObjectId(id) };
    } else {
      query = { id };
    }

    const result = await db.collection('users').updateOne(
      query,
      { $set: { status, updatedAt: new Date() } }
    );

    return result.matchedCount > 0 || result.modifiedCount > 0;
  }

  async recordLastLogin(id: string): Promise<void> {
    try {
      const { db } = await connectToDatabase();
      let query: any;
      if (/^[0-9a-fA-F]{24}$/.test(id)) {
        query = { _id: new ObjectId(id) };
      } else {
        query = { id };
      }
      await db.collection('users').updateOne(
        query,
        { $set: { lastLogin: new Date() } }
      );
    } catch {
      // non-blocking
    }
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
    identifier: { id?: string; email?: string; username?: string },
    updates: {
      displayName?: string;
      username?: string;
      gradeLevel?: string;
      schoolName?: string;
      subjectSpecialty?: string;
      bio?: string;
      preferredLanguage?: string;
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
    } else if (identifier.username) {
      query = { username: { $regex: `^${identifier.username.trim()}$`, $options: 'i' } };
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
    if (typeof updates.username === 'string') {
      setFields.username = updates.username.trim().toLowerCase();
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
    if (typeof updates.preferredLanguage === 'string' && ['en', 'vi'].includes(updates.preferredLanguage)) {
      setFields.preferredLanguage = updates.preferredLanguage;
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
    if (!cleanEmail) return null;
    let user = await db.collection('users').findOne({ email: cleanEmail });
    if (!user) {
      const escaped = cleanEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      user = await db.collection('users').findOne({
        email: { $regex: `^${escaped}$`, $options: 'i' }
      });
    }
    return user || null;
  }

  /**
   * Find raw user document by username (includes passwordHash for auth verification)
   */
  async findByUsername(username: string): Promise<any | null> {
    const { db } = await connectToDatabase();
    const cleanUsername = username.trim().toLowerCase().replace(/^@/, '');
    if (!cleanUsername) return null;
    let user = await db.collection('users').findOne({ username: cleanUsername });
    if (!user) {
      const escaped = cleanUsername.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      user = await db.collection('users').findOne({
        username: { $regex: `^${escaped}$`, $options: 'i' }
      });
    }
    return user || null;
  }

  /**
   * Find raw user document by either email or username (uses indexed exact match first)
   */
  async findByEmailOrUsername(identifier: string): Promise<any | null> {
    const { db } = await connectToDatabase();
    const clean = identifier.trim().toLowerCase();
    if (!clean) return null;

    const cleanUsername = clean.startsWith('@') ? clean.slice(1) : clean;

    let user = await db.collection('users').findOne({
      $or: [
        { email: clean },
        { username: cleanUsername }
      ]
    });
    if (!user) {
      const escapedEmail = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const escapedUser = cleanUsername.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      user = await db.collection('users').findOne({
        $or: [
          { email: { $regex: `^${escapedEmail}$`, $options: 'i' } },
          { username: { $regex: `^${escapedUser}$`, $options: 'i' } }
        ]
      });
    }
    return user || null;
  }

  /**
   * Check if a username is already taken by another user
   */
  async isUsernameTaken(username: string, excludeUserId?: string): Promise<boolean> {
    const { db } = await connectToDatabase();
    const cleanUsername = username.trim().toLowerCase();
    if (!cleanUsername) return false;

    const query: any = {
      username: { $regex: `^${cleanUsername}$`, $options: 'i' }
    };

    if (excludeUserId) {
      if (/^[0-9a-fA-F]{24}$/.test(excludeUserId)) {
        query._id = { $ne: new ObjectId(excludeUserId) };
      } else {
        query.id = { $ne: excludeUserId };
      }
    }

    const count = await db.collection('users').countDocuments(query);
    return count > 0;
  }

  /**
   * Generate a unique slug username from a full name (e.g. "Lê Văn An" -> "levanan" or "levanan1")
   */
  async suggestUniqueUsername(fullName: string, excludeUserId?: string): Promise<string> {
    if (!fullName || typeof fullName !== 'string') return '';
    let base = fullName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd')
      .replace(/[^a-z0-9]/g, '')
      .trim();

    if (!base) base = 'user';

    let candidate = base;
    let counter = 1;

    while (await this.isUsernameTaken(candidate, excludeUserId)) {
      candidate = `${base}${counter}`;
      counter++;
      if (counter > 100) {
        candidate = `${base}${Math.floor(100 + Math.random() * 900)}`;
        break;
      }
    }

    return candidate;
  }

  /**
   * Check if an email is already taken by another user
   */
  async isEmailTaken(email: string, excludeUserId?: string): Promise<boolean> {
    const { db } = await connectToDatabase();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return false;

    const query: any = {
      email: { $regex: `^${cleanEmail}$`, $options: 'i' }
    };

    if (excludeUserId) {
      if (/^[0-9a-fA-F]{24}$/.test(excludeUserId)) {
        query._id = { $ne: new ObjectId(excludeUserId) };
      } else {
        query.id = { $ne: excludeUserId };
      }
    }

    const count = await db.collection('users').countDocuments(query);
    return count > 0;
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
   * Create a new user account document with hashed password, 6-character loginCode, and student PIN
   */
  async create(data: {
    email: string;
    username?: string;
    passwordHash: string;
    loginCode?: string;
    pin?: string;
    role?: string;
    status?: string;
    displayName?: string;
    schoolName?: string;
    gradeLevel?: string;
    subjectSpecialty?: string;
    bio?: string;
    [key: string]: any;
  }): Promise<any> {
    const { db } = await connectToDatabase();
    const cleanEmail = data.email.trim().toLowerCase();
    const cleanUsername = data.username ? data.username.trim().toLowerCase().replace(/^@/, '') : '';
    const displayName = data.displayName?.trim() || '';
    const avatarInitials = computeAvatarInitials(displayName, cleanEmail);

    // Generate 6-character alphanumeric login code (hashed in DB)
    const rawLoginCode = data.loginCode && /^[a-zA-Z0-9]{6}$/.test(data.loginCode.trim())
      ? data.loginCode.trim().toUpperCase()
      : generateLoginCode();
    const loginCodeHash = await bcrypt.hash(rawLoginCode, 10);

    // Generate random 4-digit PIN for backwards compatibility
    const rawPin = data.pin && /^\d{4}$/.test(data.pin.trim())
      ? data.pin.trim()
      : Math.floor(1000 + Math.random() * 9000).toString();
    const pinHash = await bcrypt.hash(rawPin, 10);

    const doc = {
      ...data,
      email: cleanEmail,
      username: cleanUsername,
      passwordHash: data.passwordHash,
      loginCodeHash,
      pinHash,
      role: data.role || 'user',
      status: data.status || 'active',
      displayName,
      avatarInitials,
      schoolName: data.schoolName?.trim() || '',
      gradeLevel: data.gradeLevel?.trim() || '',
      subjectSpecialty: data.subjectSpecialty?.trim() || '',
      bio: data.bio?.trim() || '',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    const result = await db.collection('users').insertOne(doc);
    return { ...doc, _id: result.insertedId.toString(), loginCode: rawLoginCode, pin: rawPin };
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

  /**
   * Reset or set a 6-character alphanumeric login code for a student user
   */
  async updateLoginCode(userId: string, customCode?: string): Promise<{ success: boolean; loginCode: string }> {
    const { db } = await connectToDatabase();
    let query: any = null;
    if (/^[0-9a-fA-F]{24}$/.test(userId)) {
      query = { _id: new ObjectId(userId) };
    } else {
      query = { id: userId };
    }

    const loginCode = customCode && /^[a-zA-Z0-9]{6}$/.test(customCode.trim())
      ? customCode.trim().toUpperCase()
      : generateLoginCode();

    const loginCodeHash = await bcrypt.hash(loginCode, 10);

    const result = await db.collection('users').updateOne(
      query,
      {
        $set: {
          loginCodeHash,
          updatedAt: new Date()
        }
      }
    );

    return {
      success: result.matchedCount > 0 || result.modifiedCount > 0,
      loginCode
    };
  }

  /**
   * Reset or set a 4-digit PIN for a student user
   */
  async updatePin(userId: string, customPin?: string): Promise<{ success: boolean; pin: string }> {
    const { db } = await connectToDatabase();
    let query: any = null;
    if (/^[0-9a-fA-F]{24}$/.test(userId)) {
      query = { _id: new ObjectId(userId) };
    } else {
      query = { id: userId };
    }

    const pin = customPin && /^\d{4}$/.test(customPin.trim())
      ? customPin.trim()
      : Math.floor(1000 + Math.random() * 9000).toString();

    const pinHash = await bcrypt.hash(pin, 10);

    const result = await db.collection('users').updateOne(
      query,
      {
        $set: {
          pinHash,
          updatedAt: new Date()
        }
      }
    );

    return {
      success: result.matchedCount > 0 || result.modifiedCount > 0,
      pin
    };
  }

  /**
   * Verify student 6-character alphanumeric login code
   */
  async verifyStudentLoginCode(userIdOrUsername: string, code: string): Promise<any | null> {
    const { db } = await connectToDatabase();
    const cleanId = (userIdOrUsername || '').trim();
    const cleanCode = (code || '').trim().toUpperCase();
    if (!cleanId || !cleanCode) return null;

    let user: any = null;

    if (/^[0-9a-fA-F]{24}$/.test(cleanId)) {
      try {
        user = await db.collection('users').findOne({ _id: new ObjectId(cleanId) });
      } catch (e) {}
    }
    if (!user) {
      user = await db.collection('users').findOne({ id: cleanId });
    }
    if (!user) {
      const slugUsername = cleanId.toLowerCase().replace(/^@/, '');
      user = await db.collection('users').findOne({ username: slugUsername });
    }
    if (!user) {
      user = await db.collection('users').findOne({ email: cleanId.toLowerCase() });
    }

    if (!user) return null;

    // Check loginCodeHash first
    if (user.loginCodeHash) {
      const isValid = await bcrypt.compare(cleanCode, user.loginCodeHash);
      if (isValid) return user;
    }

    // Fallback: check pinHash
    if (user.pinHash) {
      const isValid = await bcrypt.compare(code.trim(), user.pinHash);
      if (isValid) return user;
    }

    return null;
  }

  /**
   * Verify student 4-digit PIN for fast authentication
   */
  async verifyStudentPin(userId: string, pin: string): Promise<any | null> {
    return this.verifyStudentLoginCode(userId, pin);
  }

  /**
   * List distinct schools that have active classes/groups or students
   */
  async listSchoolsWithClasses(): Promise<{ name: string; classCount: number; studentCount: number }[]> {
    const { db } = await connectToDatabase();
    
    // Aggregation on groups collection
    const groupSchools = await db.collection('groups').aggregate([
      { $match: { schoolName: { $exists: true, $ne: '' } } },
      {
        $group: {
          _id: '$schoolName',
          classCount: { $sum: 1 },
          studentEmails: { $push: '$studentEmails' }
        }
      }
    ]).toArray();

    // Aggregation on users collection (for students who have schoolName set)
    const userSchools = await db.collection('users').aggregate([
      { $match: { schoolName: { $exists: true, $ne: '' }, role: { $in: ['user', 'student'] } } },
      {
        $group: {
          _id: '$schoolName',
          studentCount: { $sum: 1 }
        }
      }
    ]).toArray();

    const schoolMap = new Map<string, { name: string; classCount: number; studentCount: number }>();

    for (const g of groupSchools) {
      const schoolName = String(g._id).trim();
      if (!schoolName) continue;
      const flatEmails = Array.isArray(g.studentEmails) ? g.studentEmails.flat() : [];
      const distinctEmails = new Set(flatEmails.filter(Boolean));
      schoolMap.set(schoolName, {
        name: schoolName,
        classCount: g.classCount || 0,
        studentCount: distinctEmails.size
      });
    }

    for (const u of userSchools) {
      const schoolName = String(u._id).trim();
      if (!schoolName) continue;
      if (schoolMap.has(schoolName)) {
        const item = schoolMap.get(schoolName)!;
        item.studentCount = Math.max(item.studentCount, u.studentCount || 0);
      } else {
        schoolMap.set(schoolName, {
          name: schoolName,
          classCount: 0,
          studentCount: u.studentCount || 0
        });
      }
    }

    return Array.from(schoolMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  /**
   * Get classes (groups) by school name for the student login step
   */
  async getClassesBySchool(schoolName: string): Promise<{ id: string; name: string; gradeLevel: string; studentCount: number }[]> {
    const { db } = await connectToDatabase();
    const cleanSchool = schoolName.trim();
    if (!cleanSchool) return [];

    const groups = await db.collection('groups')
      .find({
        schoolName: { $regex: `^${cleanSchool.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' }
      })
      .sort({ name: 1 })
      .toArray();

    return groups.map(g => ({
      id: g._id ? g._id.toString() : g.id,
      name: g.name || 'Unnamed Class',
      gradeLevel: g.gradeLevel || '',
      studentCount: Array.isArray(g.studentEmails) ? g.studentEmails.length : 0
    }));
  }

  /**
   * Get safe public student roster for a class (No emails, No passwords, No pinHashes)
   */
  async getStudentsByClass(groupId: string): Promise<{ id: string; displayName: string; username: string; avatarInitials: string }[]> {
    const { db } = await connectToDatabase();
    if (!groupId) return [];

    let group: any = null;
    if (/^[0-9a-fA-F]{24}$/.test(groupId)) {
      try {
        group = await db.collection('groups').findOne({ _id: new ObjectId(groupId) });
      } catch (e) {}
    }
    if (!group) {
      group = await db.collection('groups').findOne({ id: groupId });
    }

    if (!group) return [];

    const studentEmails: string[] = Array.isArray(group.studentEmails)
      ? group.studentEmails.map((e: any) => String(e).toLowerCase().trim())
      : [];

    let users: any[] = [];
    if (studentEmails.length > 0) {
      users = await db.collection('users')
        .find(
          {
            email: { $in: studentEmails },
            status: { $ne: 'suspended' }
          },
          { projection: { _id: 1, id: 1, displayName: 1, username: 1, avatarInitials: 1, email: 1 } }
        )
        .sort({ displayName: 1, username: 1 })
        .toArray();
    }

    // If no direct emails matched, or if schoolName & gradeLevel exist on group, also match users
    if (users.length === 0 && group.schoolName && group.gradeLevel) {
      users = await db.collection('users')
        .find(
          {
            schoolName: { $regex: `^${group.schoolName.trim()}$`, $options: 'i' },
            gradeLevel: { $regex: `^${group.gradeLevel.trim()}$`, $options: 'i' },
            role: { $in: ['user', 'student'] },
            status: { $ne: 'suspended' }
          },
          { projection: { _id: 1, id: 1, displayName: 1, username: 1, avatarInitials: 1, email: 1 } }
        )
        .sort({ displayName: 1, username: 1 })
        .toArray();
    }

    return users.map(u => ({
      id: u._id.toString(),
      displayName: u.displayName || u.username || 'Student',
      username: u.username || '',
      avatarInitials: u.avatarInitials || computeAvatarInitials(u.displayName, u.email || u.username)
    }));
  }

  /**
   * Comprehensive admin update for user profile, credentials, and settings
   */
  async adminUpdateUser(
    id: string,
    updates: {
      displayName?: string;
      email?: string;
      username?: string;
      schoolName?: string;
      gradeLevel?: string;
      subjectSpecialty?: string;
      bio?: string;
      role?: string;
      status?: string;
      passwordHash?: string;
    }
  ): Promise<UserSummary | null> {
    const { db } = await connectToDatabase();
    let query: any = null;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      query = { _id: new ObjectId(id) };
    } else {
      query = { id };
    }

    const existing = await db.collection('users').findOne(query);
    if (!existing) return null;

    const setFields: any = {
      updatedAt: new Date()
    };

    let targetEmail = existing.email;
    if (typeof updates.email === 'string') {
      targetEmail = updates.email.trim().toLowerCase();
      setFields.email = targetEmail;
    }

    let targetName = existing.displayName || '';
    if (typeof updates.displayName === 'string') {
      targetName = updates.displayName.trim();
      setFields.displayName = targetName;
    }

    setFields.avatarInitials = computeAvatarInitials(targetName, targetEmail);

    if (typeof updates.username === 'string') {
      setFields.username = updates.username.trim().toLowerCase().replace(/^@/, '');
    }
    if (typeof updates.schoolName === 'string') {
      setFields.schoolName = updates.schoolName.trim();
    }
    if (typeof updates.gradeLevel === 'string') {
      setFields.gradeLevel = updates.gradeLevel.trim();
    }
    if (typeof updates.subjectSpecialty === 'string') {
      setFields.subjectSpecialty = updates.subjectSpecialty.trim();
    }
    if (typeof updates.bio === 'string') {
      setFields.bio = updates.bio.trim();
    }
    if (typeof updates.role === 'string') {
      setFields.role = updates.role;
    }
    if (typeof updates.status === 'string') {
      setFields.status = updates.status;
    }
    if (updates.passwordHash) {
      setFields.passwordHash = updates.passwordHash;
    }

    const result = await db.collection('users').findOneAndUpdate(
      query,
      { $set: setFields },
      { returnDocument: 'after', projection: { passwordHash: 0, password: 0 } }
    );

    if (!result) return null;
    return mapUserDocument(result);
  }
}

export const userRepo = new MongoUserRepository();


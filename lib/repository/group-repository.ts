// lib/repository/group-repository.ts — Cohort and Class (Groups) Management Repository
import { ObjectId } from 'mongodb';
import { connectToDatabase } from './db';

export interface GroupRecord {
  _id: string;
  id: string;
  name: string;
  educatorId: string;
  createdBy?: string;
  studentEmails: string[];
  description?: string;
  schoolName?: string;
  gradeLevel?: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  studentCount?: number;
}

export interface CreateGroupInput {
  name: string;
  educatorId: string;
  studentEmails?: string[];
  description?: string;
  schoolName?: string;
  gradeLevel?: string;
}

function cleanEmailList(emails: unknown): string[] {
  if (!Array.isArray(emails)) return [];
  const validEmailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const set = new Set<string>();
  for (const item of emails) {
    if (typeof item === 'string') {
      const clean = item.trim().toLowerCase();
      if (clean && validEmailRegex.test(clean)) {
        set.add(clean);
      }
    }
  }
  return Array.from(set);
}

function mapGroupDocument(doc: any): GroupRecord {
  const rawId = doc._id ? doc._id.toString() : doc.id;
  const studentEmails = Array.isArray(doc.studentEmails)
    ? doc.studentEmails.map((e: any) => String(e).trim().toLowerCase())
    : [];

  return {
    _id: rawId,
    id: rawId,
    name: doc.name || 'Untitled Group',
    educatorId: doc.educatorId || doc.createdBy || '',
    createdBy: doc.createdBy || doc.educatorId || '',
    studentEmails,
    description: doc.description || '',
    schoolName: doc.schoolName || '',
    gradeLevel: doc.gradeLevel || '',
    createdAt: doc.createdAt || new Date(),
    updatedAt: doc.updatedAt || doc.createdAt || new Date(),
    studentCount: studentEmails.length
  };
}

function buildIdFilter(groupId: string): any {
  if (/^[0-9a-fA-F]{24}$/.test(groupId)) {
    return {
      $or: [
        { _id: new ObjectId(groupId) },
        { _id: groupId },
        { id: groupId }
      ]
    };
  }
  return {
    $or: [
      { _id: groupId },
      { id: groupId }
    ]
  };
}

export class MongoGroupRepository {
  /**
   * Tạo nhóm mới (Create new group)
   */
  async createGroup(data: CreateGroupInput): Promise<GroupRecord> {
    const {
      name,
      educatorId,
      studentEmails = [],
      description = '',
      schoolName = '',
      gradeLevel = ''
    } = data;

    if (!name || typeof name !== 'string' || !name.trim()) {
      throw new Error('Group name is required / Tên lớp là bắt buộc');
    }

    if (!educatorId || typeof educatorId !== 'string' || !educatorId.trim()) {
      throw new Error('Educator ID is required / ID giáo viên là bắt buộc');
    }

    const { db } = await connectToDatabase();
    const cleanEmails = cleanEmailList(studentEmails);
    const now = new Date();

    const doc = {
      name: name.trim(),
      educatorId: educatorId.trim(),
      createdBy: educatorId.trim(),
      studentEmails: cleanEmails,
      description: description.trim(),
      schoolName: typeof schoolName === 'string' ? schoolName.trim() : '',
      gradeLevel: typeof gradeLevel === 'string' ? gradeLevel.trim() : '',
      createdAt: now,
      updatedAt: now
    };

    const result = await db.collection('groups').insertOne(doc);
    return mapGroupDocument({ ...doc, _id: result.insertedId });
  }

  /**
   * Lấy danh sách nhóm do giáo viên tạo (Get groups created by educator)
   */
  async getGroupsByEducator(educatorId: string): Promise<GroupRecord[]> {
    if (!educatorId) return [];
    const { db } = await connectToDatabase();

    const docs = await db.collection('groups')
      .find({
        $or: [
          { educatorId: String(educatorId) },
          { createdBy: String(educatorId) }
        ]
      })
      .sort({ createdAt: -1 })
      .toArray();

    return docs.map(mapGroupDocument);
  }

  /**
   * Lấy chi tiết nhóm theo ID
   */
  async getGroupById(groupId: string): Promise<GroupRecord | null> {
    if (!groupId) return null;
    const { db } = await connectToDatabase();

    const doc = await db.collection('groups').findOne(buildIdFilter(groupId));
    return doc ? mapGroupDocument(doc) : null;
  }

  /**
   * Lấy danh sách nhóm theo danh sách IDs
   */
  async getGroupsByIds(groupIds: string[]): Promise<GroupRecord[]> {
    if (!Array.isArray(groupIds) || groupIds.length === 0) return [];
    const { db } = await connectToDatabase();

    const objectIds: ObjectId[] = [];
    const stringIds: string[] = [];

    for (const gid of groupIds) {
      if (typeof gid === 'string') {
        stringIds.push(gid);
        if (/^[0-9a-fA-F]{24}$/.test(gid)) {
          objectIds.push(new ObjectId(gid));
        }
      }
    }

    const orConditions: any[] = [
      { id: { $in: stringIds } },
      { _id: { $in: stringIds } }
    ];
    if (objectIds.length > 0) {
      orConditions.push({ _id: { $in: objectIds } });
    }

    const docs = await db.collection('groups').find({
      $or: orConditions
    } as any).toArray();

    return docs.map(mapGroupDocument);
  }

  /**
   * Thêm học sinh vào nhóm (Add students to group)
   */
  async addStudentsToGroup(groupId: string, emails: string[]): Promise<GroupRecord | null> {
    if (!groupId) return null;
    const cleanEmails = cleanEmailList(emails);
    if (cleanEmails.length === 0) {
      return this.getGroupById(groupId);
    }

    const { db } = await connectToDatabase();
    const now = new Date();

    const result = await db.collection('groups').findOneAndUpdate(
      buildIdFilter(groupId),
      {
        $addToSet: {
          studentEmails: { $each: cleanEmails }
        },
        $set: {
          updatedAt: now
        }
      },
      { returnDocument: 'after' }
    );

    const doc = result && 'value' in result ? (result as any).value : result;
    return doc ? mapGroupDocument(doc) : this.getGroupById(groupId);
  }

  /**
   * Xóa một học sinh khỏi nhóm (Remove student from group)
   */
  async removeStudentFromGroup(groupId: string, email: string): Promise<GroupRecord | null> {
    if (!groupId || !email) return null;
    const cleanEmail = email.trim().toLowerCase();

    const { db } = await connectToDatabase();
    const now = new Date();

    const result = await db.collection('groups').findOneAndUpdate(
      buildIdFilter(groupId),
      {
        $pull: {
          studentEmails: cleanEmail
        } as any,
        $set: {
          updatedAt: now
        }
      },
      { returnDocument: 'after' }
    );

    const doc = result && 'value' in result ? (result as any).value : result;
    return doc ? mapGroupDocument(doc) : this.getGroupById(groupId);
  }

  /**
   * Xóa nhiều học sinh khỏi nhóm (Remove multiple students from group)
   */
  async removeStudentsFromGroup(groupId: string, emails: string[]): Promise<GroupRecord | null> {
    if (!groupId) return null;
    const cleanEmails = cleanEmailList(emails);
    if (cleanEmails.length === 0) return this.getGroupById(groupId);

    const { db } = await connectToDatabase();
    const now = new Date();

    const result = await db.collection('groups').findOneAndUpdate(
      buildIdFilter(groupId),
      {
        $pull: {
          studentEmails: { $in: cleanEmails }
        } as any,
        $set: {
          updatedAt: now
        }
      },
      { returnDocument: 'after' }
    );

    const doc = result && 'value' in result ? (result as any).value : result;
    return doc ? mapGroupDocument(doc) : this.getGroupById(groupId);
  }

  /**
   * Cập nhật thông tin nhóm (Tên, mô tả)
   */
  async updateGroup(
    groupId: string,
    data: {
      name?: string;
      description?: string;
      schoolName?: string;
      gradeLevel?: string;
    }
  ): Promise<GroupRecord | null> {
    if (!groupId) return null;
    const { db } = await connectToDatabase();

    const updateFields: any = { updatedAt: new Date() };
    if (typeof data.name === 'string' && data.name.trim()) {
      updateFields.name = data.name.trim();
    }
    if (typeof data.description === 'string') {
      updateFields.description = data.description.trim();
    }
    if (typeof data.schoolName === 'string') {
      updateFields.schoolName = data.schoolName.trim();
    }
    if (typeof data.gradeLevel === 'string') {
      updateFields.gradeLevel = data.gradeLevel.trim();
    }

    const result = await db.collection('groups').findOneAndUpdate(
      buildIdFilter(groupId),
      { $set: updateFields },
      { returnDocument: 'after' }
    );

    const doc = result && 'value' in result ? (result as any).value : result;
    return doc ? mapGroupDocument(doc) : this.getGroupById(groupId);
  }

  /**
   * Xóa nhóm
   */
  async deleteGroup(groupId: string, educatorId?: string): Promise<boolean> {
    if (!groupId) return false;
    const { db } = await connectToDatabase();

    const filter: any = buildIdFilter(groupId);
    if (educatorId) {
      filter.$and = [
        {
          $or: [
            { educatorId: String(educatorId) },
            { createdBy: String(educatorId) }
          ]
        }
      ];
    }

    const res = await db.collection('groups').deleteOne(filter);
    return (res.deletedCount || 0) > 0;
  }

  /**
   * Lấy danh sách ID các nhóm mà học sinh thuộc về thông qua email
   * (Find all group IDs where student email belongs)
   */
  async getGroupIdsForStudent(email: string): Promise<string[]> {
    if (!email || typeof email !== 'string') return [];
    const cleanEmail = email.trim().toLowerCase();
    const { db } = await connectToDatabase();

    const docs = await db.collection('groups')
      .find(
        { studentEmails: cleanEmail },
        { projection: { _id: 1, id: 1 } }
      )
      .toArray();

    return docs.map(d => d._id ? d._id.toString() : d.id);
  }

  /**
   * Lấy danh sách các nhóm mà học sinh tham gia
   */
  async getGroupsForStudent(email: string): Promise<GroupRecord[]> {
    if (!email || typeof email !== 'string') return [];
    const cleanEmail = email.trim().toLowerCase();
    const { db } = await connectToDatabase();

    const docs = await db.collection('groups')
      .find({ studentEmails: cleanEmail })
      .sort({ name: 1 })
      .toArray();

    return docs.map(mapGroupDocument);
  }

  /**
   * Toàn bộ nhóm trong hệ thống (dành cho Admin)
   */
  async listAllGroups(): Promise<GroupRecord[]> {
    const { db } = await connectToDatabase();
    const docs = await db.collection('groups').find({}).sort({ createdAt: -1 }).toArray();
    return docs.map(mapGroupDocument);
  }
}

export const groupRepo = new MongoGroupRepository();

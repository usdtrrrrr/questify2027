import { useState, useEffect } from 'react';
import { UserItem } from './types';

export type TemplateType = 'student' | 'educator' | 'admin' | 'custom';

interface UseCreateUserFormOptions {
  onUserCreated: (user: UserItem, message: string) => void;
  onClose: () => void;
}

export function useCreateUserForm({ onUserCreated, onClose }: UseCreateUserFormOptions) {
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateType>('student');

  // Groups state
  const [groups, setGroups] = useState<Array<{ id: string; name: string; schoolName?: string; gradeLevel?: string }>>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');

  // Form State
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('Student2026!');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<'user' | 'educator' | 'admin'>('user');
  const [status, setStatus] = useState<'active' | 'suspended' | 'inactive'>('active');
  const [displayName, setDisplayName] = useState('');
  const [schoolName, setSchoolName] = useState('Lincoln High School');
  const [customSchool, setCustomSchool] = useState('');
  const [gradeLevel, setGradeLevel] = useState('Grade 10 - Class A');
  const [customGrade, setCustomGrade] = useState('');
  const [subjectSpecialty, setSubjectSpecialty] = useState('');
  const [customSubject, setCustomSubject] = useState('');
  const [bio, setBio] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch groups once on mount
  useEffect(() => {
    fetch('/api/groups?all=true')
      .then((res) => res.json())
      .then((data) => {
        if (data?.groups && Array.isArray(data.groups)) {
          setGroups(
            data.groups.map((g: any) => ({
              id: g.id || g._id || '',
              name: g.name || 'Unnamed Group',
              schoolName: g.schoolName || '',
              gradeLevel: g.gradeLevel || ''
            }))
          );
        }
      })
      .catch((err) => {
        console.error('Failed to load groups for user assignment:', err);
      });
  }, []);

  // Generate a random secure password
  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*';
    let res = '';
    for (let i = 0; i < 10; i++) {
      res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(res);
  };

  // Apply template defaults when template type changes
  const applyTemplate = (tpl: TemplateType) => {
    setSelectedTemplate(tpl);
    setError(null);

    if (tpl === 'student') {
      setRole('user');
      setPassword('Student2026!');
      setSchoolName('Lincoln High School');
      setGradeLevel('Grade 10 - Class A');
      setSubjectSpecialty('');
      setBio('Enrolled in standard academic track.');
    } else if (tpl === 'educator') {
      setRole('educator');
      setPassword('Educator2026!');
      setSchoolName('Lincoln High School');
      setGradeLevel('');
      setSubjectSpecialty('Information Management');
      setBio('Faculty educator and curriculum coordinator.');
    } else if (tpl === 'admin') {
      setRole('admin');
      setPassword('AdminPass2026!');
      setSchoolName('');
      setGradeLevel('');
      setSubjectSpecialty('');
      setBio('Platform administrator with full governance access.');
    } else {
      // custom
      setPassword('');
      setSchoolName('');
      setGradeLevel('');
      setSubjectSpecialty('');
      setBio('');
    }
  };

  // Preset quick cohort chips
  const applyCohortPreset = (school: string, grade: string) => {
    setSchoolName(school);
    setGradeLevel(grade);
    setCustomSchool('');
    setCustomGrade('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please provide a valid email address.');
      return;
    }

    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    const effectiveSchool = schoolName === '__custom__' ? customSchool.trim() : schoolName.trim();
    const effectiveGrade = gradeLevel === '__custom__' ? customGrade.trim() : gradeLevel.trim();
    const effectiveSubject = subjectSpecialty === '__custom__' ? customSubject.trim() : subjectSpecialty.trim();

    setLoading(true);

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          username: username.trim().toLowerCase(),
          password,
          role,
          status,
          displayName: displayName.trim(),
          schoolName: effectiveSchool,
          gradeLevel: effectiveGrade,
          subjectSpecialty: effectiveSubject,
          bio: bio.trim()
        })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to create user account.');
        setLoading(false);
        return;
      }

      onUserCreated(
        data.user,
        `Account for ${data.user.email} (${data.user.role.toUpperCase()}) created successfully!`
      );

      // If a group was selected, assign the new user to that group
      if (selectedGroupId) {
        try {
          await fetch(`/api/groups/${selectedGroupId}/members`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: cleanEmail })
          });
        } catch (groupErr) {
          console.error('Failed to assign user to group:', groupErr);
        }
      }

      onClose();
    } catch (err: any) {
      setError(err.message || 'Network error while creating user account.');
    } finally {
      setLoading(false);
    }
  };

  return {
    selectedTemplate,
    applyTemplate,
    applyCohortPreset,
    groups,
    selectedGroupId,
    setSelectedGroupId,
    email,
    setEmail,
    username,
    setUsername,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    generatePassword,
    role,
    setRole,
    status,
    setStatus,
    displayName,
    setDisplayName,
    schoolName,
    setSchoolName,
    customSchool,
    setCustomSchool,
    gradeLevel,
    setGradeLevel,
    customGrade,
    setCustomGrade,
    subjectSpecialty,
    setSubjectSpecialty,
    customSubject,
    setCustomSubject,
    bio,
    setBio,
    loading,
    error,
    handleSubmit
  };
}

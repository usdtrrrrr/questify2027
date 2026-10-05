import { useState, useEffect } from 'react';
import { UserItem } from './types';
import type { GroupOption } from './CohortFieldsSection';

export type TemplateType = 'student' | 'educator' | 'admin' | 'custom';

interface UseCreateUserFormOptions {
  onUserCreated: (user: UserItem, message: string) => void;
  onClose: () => void;
}

export function useCreateUserForm({ onUserCreated, onClose }: UseCreateUserFormOptions) {
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateType>('student');

  // Groups state
  const [groups, setGroups] = useState<GroupOption[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');

  // Form State
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [loginCode, setLoginCode] = useState(() => {
    const digits = '23456789';
    const letters = 'ABCDEFGHJKMNPQRSTUVWXYZ';
    const numLetters = Math.random() < 0.5 ? 1 : 2;
    const numDigits = 6 - numLetters;
    const chars: string[] = [];
    for (let i = 0; i < numLetters; i++) {
      chars.push(letters.charAt(Math.floor(Math.random() * letters.length)));
    }
    for (let i = 0; i < numDigits; i++) {
      chars.push(digits.charAt(Math.floor(Math.random() * digits.length)));
    }
    for (let i = chars.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars.join('');
  });
  const [password, setPassword] = useState('Student2026!');
  const [confirmPassword, setConfirmPassword] = useState('Student2026!');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [role, setRole] = useState<'user' | 'educator' | 'admin'>('user');
  const [status, setStatus] = useState<'active' | 'suspended' | 'inactive'>('active');
  const [displayName, setDisplayName] = useState('');

  // Auto-linked School & Grade (derived from selected group)
  const [schoolName, setSchoolName] = useState('');
  const [gradeLevel, setGradeLevel] = useState('');

  // Subject specialty for educators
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
          const mappedGroups: GroupOption[] = data.groups.map((g: any) => ({
            id: g.id || g._id || '',
            name: g.name || 'Unnamed Group',
            schoolName: g.schoolName || '',
            gradeLevel: g.gradeLevel || '',
            studentEmails: Array.isArray(g.studentEmails) ? g.studentEmails : [],
            description: g.description || ''
          }));
          setGroups(mappedGroups);
        }
      })
      .catch((err) => {
        console.error('Failed to load groups for user assignment:', err);
      });
  }, []);

  // Handle group selection and auto-linking of school and grade
  const handleSelectGroup = (groupId: string) => {
    setSelectedGroupId(groupId);
    if (!groupId) {
      setSchoolName('');
      setGradeLevel('');
      return;
    }
    const matched = groups.find((g) => g.id === groupId);
    if (matched) {
      setSchoolName(matched.schoolName || '');
      setGradeLevel(matched.gradeLevel || '');
    }
  };

  // Generate a random 6-character login code (4-5 digits + 1-2 letters, numeric-heavy)
  const generateRandomLoginCode = () => {
    const digits = '23456789';
    const letters = 'ABCDEFGHJKMNPQRSTUVWXYZ';
    const numLetters = Math.random() < 0.5 ? 1 : 2;
    const numDigits = 6 - numLetters;
    const chars: string[] = [];
    for (let i = 0; i < numLetters; i++) {
      chars.push(letters.charAt(Math.floor(Math.random() * letters.length)));
    }
    for (let i = 0; i < numDigits; i++) {
      chars.push(digits.charAt(Math.floor(Math.random() * digits.length)));
    }
    for (let i = chars.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    setLoginCode(chars.join(''));
  };

  // Auto-suggest username when Full Name changes
  const handleDisplayNameChange = async (name: string) => {
    setDisplayName(name);
    if (!name.trim()) return;
    try {
      const res = await fetch(`/api/admin/users/suggest-username?name=${encodeURIComponent(name.trim())}`);
      const data = await res.json();
      if (data.success && data.username) {
        setUsername(data.username);
        setEmail(`${data.username}@school.edu`);
        if (data.defaultPassword && (!password || password === 'Student2026!')) {
          setPassword(data.defaultPassword);
          setConfirmPassword(data.defaultPassword);
        }
      }
    } catch (e) {
      // Non-fatal suggestion failure
    }
  };

  // Generate a random secure password
  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*';
    let res = '';
    for (let i = 0; i < 10; i++) {
      res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(res);
    setConfirmPassword(res);
    setShowPassword(true);
    setShowConfirmPassword(true);
  };

  // Apply template defaults when template type changes
  const applyTemplate = (tpl: TemplateType) => {
    setSelectedTemplate(tpl);
    setError(null);

    if (tpl === 'student') {
      setRole('user');
      setPassword('Student2026!');
      setConfirmPassword('Student2026!');
      generateRandomLoginCode();
      setSubjectSpecialty('');
      setBio('Enrolled in standard academic track.');
    } else if (tpl === 'educator') {
      setRole('educator');
      setPassword('Educator2026!');
      setConfirmPassword('Educator2026!');
      setSubjectSpecialty('Information Management');
      setBio('Faculty educator and curriculum coordinator.');
    } else if (tpl === 'admin') {
      setRole('admin');
      setPassword('AdminPass2026!');
      setConfirmPassword('AdminPass2026!');
      setSelectedGroupId('');
      setSchoolName('');
      setGradeLevel('');
      setSubjectSpecialty('');
      setBio('Platform administrator with full governance access.');
    } else {
      // custom
      setPassword('');
      setConfirmPassword('');
      setSelectedGroupId('');
      setSchoolName('');
      setGradeLevel('');
      setSubjectSpecialty('');
      setBio('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please provide a valid email address.');
      return;
    }

    const cleanUsername = username.trim().toLowerCase().replace(/^@/, '');
    if (!cleanUsername) {
      setError('Username is required / Tên người dùng là bắt buộc.');
      return;
    }

    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match / Mật khẩu xác nhận không khớp.');
      return;
    }

    // Auto-linked from group
    const matchedGroup = selectedGroupId ? groups.find((g) => g.id === selectedGroupId) : null;
    const effectiveSchool = matchedGroup ? (matchedGroup.schoolName || '').trim() : schoolName.trim();
    const effectiveGrade = matchedGroup ? (matchedGroup.gradeLevel || '').trim() : gradeLevel.trim();
    const effectiveSubject = subjectSpecialty === '__custom__' ? customSubject.trim() : subjectSpecialty.trim();

    setLoading(true);

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          username: cleanUsername,
          password,
          loginCode: role === 'user' ? loginCode : undefined,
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

      const successMsg = data.user?.loginCode
        ? `Tạo tài khoản thành công! Username: @${data.user.username} | Mã đăng nhập: ${data.user.loginCode}`
        : `Tạo tài khoản ${data.user.username || data.user.email} thành công!`;

      onUserCreated(data.user, successMsg);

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
    groups,
    selectedGroupId,
    handleSelectGroup,
    email,
    setEmail,
    username,
    setUsername,
    loginCode,
    setLoginCode,
    generateRandomLoginCode,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    generatePassword,
    role,
    setRole,
    status,
    setStatus,
    displayName,
    setDisplayName,
    handleDisplayNameChange,
    schoolName,
    gradeLevel,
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

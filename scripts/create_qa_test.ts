import { MongoClient } from 'mongodb';
import { computeAnswerHash } from '../lib/answer-hash';
import { stripAnswerKey } from '../lib/types';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

async function main() {
  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL || 'mongodb://localhost:27017/applet';
  assertSafeScriptDatabase(resolveScriptDbName(undefined, uri));
  const client = new MongoClient(uri);
  await client.connect();
  const db = process.env.MONGODB_DB?.trim() ? client.db(process.env.MONGODB_DB.trim()) : client.db();
  assertSafeScriptDatabase(db.databaseName);

  const testId = 'test_qa_all_types';
  const now = new Date().toISOString();

  // Define 6 questions: 1 of each type
  const rawQuestions = [
    // 1. single_choice
    {
      id: 'QA0101',
      testId: testId,
      levelId: testId,
      question_type: 'single_choice',
      category: 'Technology Basics',
      question_text: 'Giao thức nào sau đây được sử dụng để truyền tải dữ liệu siêu văn bản an toàn và bảo mật trên mạng Internet?',
      options: ['HTTPS', 'HTTP', 'FTP', 'Telnet'],
      correct_answer: ['HTTPS'],
      explanation: 'HTTPS (Hypertext Transfer Protocol Secure) sử dụng mã hóa SSL/TLS để bảo mật dữ liệu giữa trình duyệt và máy chủ web.',
      points: 10,
      required: false,
      image_url: null,
      tags: ['QA', 'Networking'],
      createdAt: now,
      updatedAt: now
    },
    // 2. multiple_choice
    {
      id: 'QA0102',
      testId: testId,
      levelId: testId,
      question_type: 'multiple_choice',
      category: 'Technology Basics',
      question_text: 'Những công nghệ nào sau đây là bộ ba công nghệ cốt lõi của giao diện người dùng (Frontend Web)? (Chọn 3 đáp án)',
      options: ['HTML', 'CSS', 'JavaScript', 'Docker', 'PostgreSQL'],
      correct_answer: ['CSS', 'HTML', 'JavaScript'],
      explanation: 'HTML định nghĩa cấu trúc nội dung, CSS định dạng giao diện trình bày, và JavaScript xử lý tương tác động trên trình duyệt web.',
      points: 10,
      required: false,
      image_url: null,
      tags: ['QA', 'WebDevelopment'],
      createdAt: now,
      updatedAt: now
    },
    // 3. multiple_true_false (3-4 statements)
    {
      id: 'QA0103',
      testId: testId,
      levelId: testId,
      question_type: 'multiple_true_false',
      category: 'Technology Basics',
      question_text: 'Đánh giá tính đúng hoặc sai cho các phát biểu dưới đây về phần cứng và mạng máy tính:',
      statements: [
        'RAM là bộ nhớ tạm thời sẽ mất dữ liệu khi tắt nguồn máy tính',
        'Địa chỉ IPv4 gồm 128 bit được chia thành 8 nhóm',
        'CPU đảm nhận vai trò thực thi các chỉ lệnh của chương trình',
        'Ổ cứng SSD có tốc độ truy xuất dữ liệu chậm hơn ổ HDD truyền thống'
      ],
      options: ['True', 'False'],
      correct_answer: ['True', 'False', 'True', 'False'],
      explanation: '• RAM là bộ nhớ khả biến (volatile), mất dữ liệu khi mất nguồn (True).\n• IPv4 gồm 32 bit gồm 4 octet, IPv6 mới là 128 bit (False).\n• CPU (Central Processing Unit) là bộ xử lý trung tâm thực thi chỉ lệnh (True).\n• Ổ SSD dùng bộ nhớ flash cho tốc độ nhanh hơn nhiều lần so với ổ đĩa từ HDD (False).',
      points: 10,
      required: false,
      image_url: null,
      tags: ['QA', 'Hardware'],
      createdAt: now,
      updatedAt: now
    },
    // 4. matching (3 pairs)
    {
      id: 'QA0104',
      testId: testId,
      levelId: testId,
      question_type: 'matching',
      category: 'Technology Basics',
      question_text: 'Ghép nối mỗi giao thức mạng ở cột bên trái với chức năng tương ứng ở cột bên phải:',
      options: [],
      correct_answer: [
        'DNS|Phân giải tên miền thành địa chỉ IP mạng',
        'DHCP|Tự động cấp phát địa chỉ IP cho thiết bị mạng',
        'FTP|Giao thức truyền tải tập tin giữa client và server'
      ],
      explanation: '• DNS (Domain Name System): Phân giải tên miền thành IP.\n• DHCP (Dynamic Host Configuration Protocol): Cấp phát IP động tự động.\n• FTP (File Transfer Protocol): Truyền nhận file giữa các hệ thống mạng.',
      points: 10,
      required: false,
      image_url: null,
      tags: ['QA', 'Protocols'],
      createdAt: now,
      updatedAt: now
    },
    // 5. ordering (4 steps)
    {
      id: 'QA0105',
      testId: testId,
      levelId: testId,
      question_type: 'ordering',
      category: 'Technology Basics',
      question_text: 'Hãy sắp xếp 4 bước cơ bản của quy trình phát triển phần mềm theo trình tự chuẩn:',
      options: [
        'Bước 1: Thu thập và phân tích yêu cầu',
        'Bước 2: Thiết kế kiến trúc và giao diện',
        'Bước 3: Lập trình mã nguồn và kiểm thử',
        'Bước 4: Triển khai hệ thống và bảo trì'
      ],
      correct_answer: [
        'Bước 1: Thu thập và phân tích yêu cầu',
        'Bước 2: Thiết kế kiến trúc và giao diện',
        'Bước 3: Lập trình mã nguồn và kiểm thử',
        'Bước 4: Triển khai hệ thống và bảo trì'
      ],
      explanation: 'Quy trình phát triển chuẩn (SDLC) diễn ra tuần tự: Phân tích yêu cầu -> Thiết kế kiến trúc/giao diện -> Lập trình & kiểm thử -> Triển khai và bảo trì sản phẩm.',
      points: 10,
      required: false,
      image_url: null,
      tags: ['QA', 'SoftwareEngineering'],
      createdAt: now,
      updatedAt: now
    },
    // 6. hotspot (2-3 zones, with image)
    {
      id: 'QA0106',
      testId: testId,
      levelId: testId,
      question_type: 'hotspot',
      category: 'Technology Basics',
      question_text: 'Quan sát hình minh họa giao diện trình duyệt web. Hãy nhấp chọn chính xác vào vùng Thanh địa chỉ URL (Address Bar):',
      image_url: 'https://i.postimg.cc/dQ8DdG9D/LV1GM1C15.png',
      options: [],
      zones: [
        {
          id: 'zone_qa_address_bar',
          label: 'Thanh địa chỉ URL (Address Bar)',
          x: 5.0,
          y: 2.0,
          width: 75.0,
          height: 18.0,
          isCorrect: true
        },
        {
          id: 'zone_qa_refresh_button',
          label: 'Nút làm mới trang (Reload / Refresh)',
          x: 82.0,
          y: 2.0,
          width: 14.0,
          height: 18.0,
          isCorrect: false
        },
        {
          id: 'zone_qa_viewport_content',
          label: 'Khu vực hiển thị nội dung tài liệu',
          x: 5.0,
          y: 25.0,
          width: 90.0,
          height: 70.0,
          isCorrect: false
        }
      ],
      correct_answer: ['zone_qa_address_bar'],
      explanation: '• Vùng thanh địa chỉ nằm ở phần trên cùng của trình duyệt, nơi hiển thị URL và cho phép người dùng nhập địa chỉ web.\n• Nút Reload nằm bên cạnh dùng để tải lại trang.\n• Vùng lớn bên dưới là khung hiển thị nội dung web.',
      points: 10,
      required: false,
      tags: ['QA', 'Hotspot'],
      createdAt: now,
      updatedAt: now
    }
  ];

  // Process questions and compute correctAnswerHash
  const questionsToInsert = rawQuestions.map(q => {
    // Check hash computed by stripAnswerKey to ensure 100% agreement
    const stripped = stripAnswerKey(q as any);
    const hash = stripped.correctAnswerHash;
    return {
      ...q,
      correctAnswerHash: hash
    };
  });

  // Test document definition
  const testDoc = {
    id: testId,
    title: 'QA Test - All Types',
    description: 'Bài kiểm tra QA gồm đầy đủ 6 dạng câu hỏi (single_choice, multiple_choice, multiple_true_false, matching, ordering, hotspot) dùng để test riêng check đáp án qua hash, chấm điểm, hiệu ứng, timer, xáo đáp án, 3 màn hình kết quả.',
    category: 'Technology Basics',
    tags: ['QA', 'AllTypes', 'Testing', 'LV1'],
    difficulty: 'Medium',
    duration: '45m',
    passing_threshold: 80,
    image_url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop',
    certificate_enabled: false,
    is_published: true,
    accessCode: '',
    accessCodes: [],
    visibility: 'public',
    isPublic: true,
    accessControl: 'public',
    allowedUsers: [],
    allowedGroups: [],
    allowedGroupIds: [],
    allowedModes: ['train', 'test', 'perfect'],
    createdBy: 'system_admin',
    questionIds: questionsToInsert.map(q => q.id),
    createdAt: now,
    updatedAt: now
  };

  // Upsert test in tests collection
  await db.collection('tests').deleteOne({ id: testId });
  const testInsertRes = await db.collection('tests').insertOne(testDoc);
  console.log('Inserted test with _id:', testInsertRes.insertedId);

  // Delete existing questions for this test and insert fresh ones
  await db.collection('questions').deleteMany({
    $or: [
      { testId: testId },
      { levelId: testId },
      { id: { $in: questionsToInsert.map(q => q.id) } }
    ]
  });
  const qInsertRes = await db.collection('questions').insertMany(questionsToInsert);
  console.log(`Inserted ${qInsertRes.insertedCount} questions.`);

  // Verify fetch
  const savedTest = await db.collection('tests').findOne({ id: testId });
  const savedQuestions = await db.collection('questions').find({ testId: testId }).sort({ id: 1 }).toArray();

  console.log('=== TEST RESULT JSON ===');
  console.log(JSON.stringify(savedTest, null, 2));

  console.log('=== 6 QUESTIONS JSON ===');
  console.log(JSON.stringify(savedQuestions, null, 2));

  await client.close();
}

main().catch(err => {
  console.error('Error creating QA test:', err);
  process.exit(1);
});

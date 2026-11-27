// app/api/pdf/preview-sample/route.ts — Test route for PDF font verification with complete Vietnamese diacritics
import React from 'react';
import { NextRequest, NextResponse } from 'next/server';
import { Document, Text, View, StyleSheet, renderToBuffer } from '@react-pdf/renderer';
import { PdfPageShell } from '@/lib/pdf/PdfPageShell';

export const dynamic = 'force-dynamic';

const sampleStyles = StyleSheet.create({
  section: {
    marginBottom: 16
  },
  heroBanner: {
    padding: 14,
    backgroundColor: '#f8fafc',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 16
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 4
  },
  subtitle: {
    fontSize: 10,
    color: '#475569'
  },
  card: {
    padding: 12,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
    marginBottom: 12
  },
  cardHeader: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 4
  },
  paragraph: {
    fontSize: 9.5,
    lineHeight: 1.45,
    color: '#334155',
    marginBottom: 6
  },
  boldText: {
    fontWeight: 'bold',
    color: '#0f172a'
  },
  diacriticsGrid: {
    padding: 8,
    backgroundColor: '#f1f5f9',
    borderRadius: 4,
    marginTop: 6
  },
  diacriticsRow: {
    fontSize: 8.5,
    color: '#1e293b',
    marginBottom: 3
  }
});

function SampleDocument() {
  return (
    <Document title="Kiem Tra Phong Chu Tieng Viet - Questify PDF" author="Questify">
      <PdfPageShell
        testTitle="BÀI THI THỬ NGHIỆM PHÔNG CHỮ TIẾNG VIỆT"
        variantCode="A"
        documentKindLabel="TÀI LIỆU KIỂM ĐỊNH BỘ FONT ROBOTO"
        generatedAt={new Date()}
      >
        <View style={sampleStyles.heroBanner}>
          <Text style={sampleStyles.title}>
            Hệ Thống Xuất Bản PDF Đề Thi & Báo Cáo Questify
          </Text>
          <Text style={sampleStyles.subtitle}>
            Kiểm tra bộ phông chữ Roboto tĩnh nhúng chuẩn Vector TrueType (.ttf) với toàn bộ bảng mã tiếng Việt.
          </Text>
        </View>

        <View style={sampleStyles.card}>
          <Text style={sampleStyles.cardHeader}>1. Quốc hiệu và Tiêu ngữ</Text>
          <Text style={[sampleStyles.paragraph, sampleStyles.boldText]}>
            CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
          </Text>
          <Text style={sampleStyles.paragraph}>
            Độc lập - Tự do - Hạnh phúc
          </Text>
        </View>

        <View style={sampleStyles.card}>
          <Text style={sampleStyles.cardHeader}>
            2. Kiểm tra các nguyên âm có dấu thanh (Huyền, Sắc, Hỏi, Ngã, Nặng)
          </Text>
          <Text style={sampleStyles.paragraph}>
            Đoạn văn kiểm tra âm điệu:{' '}
            <Text style={sampleStyles.boldText}>
              &ldquo;Việt Nam đất nước ta ơi! Mênh mông biển lúa đâu trời đẹp hơn. Cánh cò bay lả rập rờn, mây mờ che đỉnh Trường Sơn sớm chiều.&rdquo;
            </Text>
          </Text>

          <View style={sampleStyles.diacriticsGrid}>
            <Text style={sampleStyles.diacriticsRow}>
              • Chữ thường: a á à ả ã ạ, ă ắ ằ ẳ ẵ ặ, â ấn ầ ẩ ẫ ậ, e é è ẻ ẽ ẹ, ê ế ề ể ễ ệ, i í ì ỉ ĩ ị, o ó ò ỏ õ ọ, ô ố ồ ổ ỗ ộ, ơ ớ ờ ở ỡ ợ, u ú ù ủ ũ ụ, ư ứ ừ ử ữ ự, y ý ỳ ỷ ỹ ỵ, đ.
            </Text>
            <Text style={sampleStyles.diacriticsRow}>
              • Chữ hoa: A Á À Ả Ã Ạ, Ă Ắ Ằ Ẳ Ẵ Ặ, Â Ấ Ầ Ẩ Ẫ Ậ, E É È Ẻ Ẽ Ẹ, Ê Ế Ề Ể Ễ Ệ, I Í Ì Ỉ Ĩ Ị, O Ó Ò Ỏ Õ Ọ, Ô Ố Ồ Ổ Ỗ Ộ, Ơ Ớ Ờ Ở Ỡ Ợ, U Ú Ù Ủ Ũ Ụ, Ư Ứ Ừ Ử Ữ Ự, Y Ý Ỳ Ỷ Ỹ Ỵ, Đ.
            </Text>
          </View>
        </View>

        <View style={sampleStyles.card}>
          <Text style={sampleStyles.cardHeader}>
            3. Ứng dụng thực tế trong quản lý lớp học và đề thi Questify
          </Text>
          <Text style={sampleStyles.paragraph}>
            Mọi bài thi in trên nền tảng Questify đều được định dạng trang A4 tiêu chuẩn với lề 15mm, tự động đánh số trang động tại chân trang theo định dạng <Text style={sampleStyles.boldText}>Trang x/y</Text>, đồng thời ghi nhận chính xác thời điểm xuất bản theo giờ Việt Nam (ICT / GMT+7).
          </Text>
          <Text style={sampleStyles.paragraph}>
            Các khối câu hỏi có hình ảnh minh họa được cấu hình chống ngắt dòng trang đột ngột, đảm bảo tính thẩm mỹ cao nhất khi giáo viên in ấn phát cho học sinh làm bài trên giấy.
          </Text>
        </View>
      </PdfPageShell>
    </Document>
  );
}

export async function GET(req: NextRequest) {
  const sampleDoc = <SampleDocument />;
  try {
    const pdfBuffer = await renderToBuffer(sampleDoc);

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'inline; filename="questify-preview-sample.pdf"',
        'Cache-Control': 'no-cache, no-store, must-revalidate'
      }
    });
  } catch (error: any) {
    console.error('Error generating sample PDF:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Không thể tạo bản PDF mẫu' },
      { status: 500 }
    );
  }
}

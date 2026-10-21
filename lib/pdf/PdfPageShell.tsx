// lib/pdf/PdfPageShell.tsx — Standard A4 page shell with 15mm margins, persistent ICT header/footer and page numbering
import React from 'react';
import { Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import { ensurePdfFontsRegistered } from './fonts';

export interface PdfPageShellProps {
  testTitle?: string;
  variantCode?: string;
  documentKindLabel?: string;
  generatedAt?: Date | string;
  children: React.ReactNode;
}

export function formatIctDateTime(dateInput?: Date | string): string {
  const date = dateInput ? new Date(dateInput) : new Date();
  const safeDate = isNaN(date.getTime()) ? new Date() : date;

  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(safeDate);
}

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Roboto',
    fontSize: 10,
    color: '#0f172a',
    backgroundColor: '#ffffff',
    // 15mm = ~42.52pt margin
    paddingTop: 42.5,
    paddingBottom: 42.5,
    paddingLeft: 42.5,
    paddingRight: 42.5
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingBottom: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: '#cbd5e1',
    marginBottom: 12
  },
  headerTitleGroup: {
    flex: 1,
    paddingRight: 10
  },
  headerTitle: {
    fontSize: 9.5,
    fontWeight: 'bold',
    color: '#0f172a',
    textTransform: 'uppercase'
  },
  headerSubtitle: {
    fontSize: 7.5,
    color: '#64748b',
    marginTop: 1.5
  },
  headerVariant: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#1e293b'
  },
  content: {
    flex: 1,
    paddingBottom: 15
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 42.5,
    right: 42.5,
    paddingTop: 5,
    borderTopWidth: 0.5,
    borderTopColor: '#cbd5e1',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  footerText: {
    fontSize: 8,
    color: '#64748b'
  },
  footerPageNumber: {
    fontSize: 8,
    fontWeight: 'bold',
    color: '#334155'
  }
});

export function PdfPageShell({
  testTitle = 'Bài Kiểm Tra Trực Tuyến Questify',
  variantCode,
  documentKindLabel,
  generatedAt,
  children
}: PdfPageShellProps) {
  ensurePdfFontsRegistered();

  const ictDateString = formatIctDateTime(generatedAt);

  return (
    <Page size="A4" style={styles.page}>
      {/* Repeating Top Header */}
      <View style={styles.header} fixed>
        <View style={styles.headerTitleGroup}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {testTitle}
          </Text>
          {documentKindLabel && (
            <Text style={styles.headerSubtitle}>{documentKindLabel}</Text>
          )}
        </View>

        {variantCode && (
          <Text style={styles.headerVariant}>Mã đề: {variantCode}</Text>
        )}
      </View>

      {/* Main Document Content */}
      <View style={styles.content}>{children}</View>

      {/* Repeating Bottom Footer with ICT Timestamp and Dynamic Page Numbers */}
      <View style={styles.footer} fixed>
        <Text style={styles.footerText}>
          Questify · {ictDateString} (ICT)
        </Text>

        {variantCode && (
          <Text style={styles.footerText}>Mã đề: {variantCode}</Text>
        )}

        <Text
          style={styles.footerPageNumber}
          render={({ pageNumber, totalPages }) => `Trang ${pageNumber} / ${totalPages}`}
        />
      </View>
    </Page>
  );
}

export default PdfPageShell;

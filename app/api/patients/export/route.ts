import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Patient from '@/models/Patient';
import * as XLSX from 'xlsx';

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status'); // optional filter

    let query: any = {};
    if (status) {
      query.status = status;
    }

    // Get all patients
    const patients = await Patient.find(query)
      .sort({ createdAt: -1 })
      .lean();

    // Prepare data for Excel
    const excelData = patients.map((patient) => ({
      'Token Number': patient.tokenNumber,
      'Name': patient.name,
      'Age': patient.age,
      'Location': patient.location,
      'Mobile': patient.mobile,
      'Status': patient.status,
      'Created At': new Date(patient.createdAt).toLocaleString(),
      'Completed At': patient.completedAt ? new Date(patient.completedAt).toLocaleString() : 'N/A',
    }));

    // Create workbook and worksheet
    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Patients');

    // Set column widths
    const columnWidths = [
      { wch: 12 }, // Token Number
      { wch: 20 }, // Name
      { wch: 8 },  // Age
      { wch: 20 }, // Location
      { wch: 15 }, // Mobile
      { wch: 12 }, // Status
      { wch: 20 }, // Created At
      { wch: 20 }, // Completed At
    ];
    worksheet['!cols'] = columnWidths;

    // Generate Excel buffer
    const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    // Return as downloadable file
    return new NextResponse(excelBuffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename=queue-cure-patients-${Date.now()}.xlsx`,
      },
    });

  } catch (error) {
    console.error('Export patients error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

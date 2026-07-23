import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Patient from '@/models/Patient';

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    // Find patient's latest waiting token
    const patient = await Patient.findOne({
      email,
      status: 'waiting',
    }).sort({ createdAt: -1 });

    if (!patient) {
      return NextResponse.json(
        { error: 'No active token found for this email' },
        { status: 404 }
      );
    }

    // Find currently serving patient (lowest token number)
    const servingPatient = await Patient.findOne({
      status: 'waiting',
    }).sort({ tokenNumber: 1 });

    // Count how many are ahead
    const patientsAhead = await Patient.countDocuments({
      status: 'waiting',
      tokenNumber: { $lt: patient.tokenNumber },
    });

    // Estimate time (10 minutes per patient)
    const estimatedMinutes = patientsAhead * 10;
    const estimatedTime = new Date(Date.now() + estimatedMinutes * 60 * 1000);

    return NextResponse.json({
      success: true,
      patient: {
        id: patient._id,
        tokenNumber: patient.tokenNumber,
        name: patient.name,
        age: patient.age,
        location: patient.location,
        mobile: patient.mobile,
        email: patient.email,
        patientsAhead,
        estimatedMinutes,
        estimatedTime,
        createdAt: patient.createdAt,
      },
      currentServing: servingPatient ? servingPatient.tokenNumber : null,
    });

  } catch (error) {
    console.error('Get my token error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

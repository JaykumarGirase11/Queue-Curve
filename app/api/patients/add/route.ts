import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Patient from '@/models/Patient';

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    
    const body = await request.json();
    const { name, age, location, mobile } = body;

    if (!name || !age || !location || !mobile) {
      return NextResponse.json(
        { error: 'All fields are required: name, age, location, mobile' },
        { status: 400 }
      );
    }

    // Get the latest token number
    const latestPatient = await Patient.findOne({ status: { $ne: 'cancelled' } })
      .sort({ tokenNumber: -1 })
      .limit(1);
    
    const nextTokenNumber = latestPatient ? latestPatient.tokenNumber + 1 : 1;

    // Create patient
    const patient = await Patient.create({
      tokenNumber: nextTokenNumber,
      name: name.trim(),
      age: parseInt(age),
      location: location.trim(),
      mobile: mobile.trim(),
      status: 'waiting',
    });

    return NextResponse.json({
      success: true,
      patient: {
        id: patient._id,
        tokenNumber: patient.tokenNumber,
        name: patient.name,
        age: patient.age,
        location: patient.location,
        mobile: patient.mobile,
        status: patient.status,
        createdAt: patient.createdAt,
      },
    });

  } catch (error: any) {
    console.error('Add patient error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

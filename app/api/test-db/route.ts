import { NextResponse } from "next/server";
import { connectToDatabase } from "../db";
import { Participant } from "../models";

export async function GET() {
  try {
    await connectToDatabase();
    
    // Test database connection by counting participants
    const count = await Participant.countDocuments();
    
    return NextResponse.json({ 
      message: "Database connection successful", 
      participantCount: count 
    });
  } catch (error) {
    console.error("Database connection test failed:", error);
    return NextResponse.json({ 
      error: "Database connection failed", 
      details: error instanceof Error ? error.message : "Unknown error" 
    }, { status: 500 });
  }
}

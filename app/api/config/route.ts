import { NextResponse } from "next/server";
import { connectToDatabase } from "../db";
import { QuizConfig } from "../models";

export async function GET() {
  await connectToDatabase();
  let config = await QuizConfig.findOne();
  
  // If no config exists, create a default one
  if (!config) {
    config = await QuizConfig.create({
      quizStartTime: null,
      quizEndTime: null,
      isActive: false,
      timerEnabled: false,
    });
  }
  
  return NextResponse.json(config);
}

export async function POST(req: Request) {
  await connectToDatabase();
  const body = await req.json();
  
  // Update or create config
  const config = await QuizConfig.findOneAndUpdate(
    {},
    body,
    { upsert: true, new: true }
  );
  
  return NextResponse.json(config);
}

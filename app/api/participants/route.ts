import { NextResponse } from "next/server";
import { connectToDatabase } from "../db";
import { Participant } from "../models";

export async function GET() {
  await connectToDatabase();
  const participants = await Participant.find()
    .sort({ 
      score: -1, 
      submissionTime: 1, 
      completedAt: 1 
    })
    .limit(200);
  return NextResponse.json(participants);
}

export async function POST(req: Request) {
  try {
    await connectToDatabase();
    const body = await req.json();
    
    const { email, phone } = body;
    
    // Check if participant with this email already exists
    const existingByEmail = await Participant.findOne({ email: email });
    if (existingByEmail) {
      // If this is a disqualification submission, update existing record instead of rejecting
      if (body.banned === true) {
        const updated = await Participant.findByIdAndUpdate(
          existingByEmail._id,
          { $set: body },
          { new: true }
        );
        await determineWinners();
        return NextResponse.json(updated, { status: 200 });
      }
      return NextResponse.json(
        { 
          error: "You have already participated in this quiz with this email address. Each participant can only attend once.",
          code: "DUPLICATE_EMAIL"
        },
        { status: 409 }
      );
    }
    
    // Check if participant with this phone number already exists
    const existingByPhone = await Participant.findOne({ phone: phone });
    if (existingByPhone) {
      // If this is a disqualification submission, update existing record instead of rejecting
      if (body.banned === true) {
        const updated = await Participant.findByIdAndUpdate(
          existingByPhone._id,
          { $set: body },
          { new: true }
        );
        await determineWinners();
        return NextResponse.json(updated, { status: 200 });
      }
      return NextResponse.json(
        { 
          error: "You have already participated in this quiz with this phone number. Each participant can only attend once.",
          code: "DUPLICATE_PHONE"
        },
        { status: 409 }
      );
    }
    
    // If no duplicates found, create the participant
    const created = await Participant.create(body);
    
    // Determine winners after creating participant
    await determineWinners();
    
    return NextResponse.json(created, { status: 201 });
    
  } catch (error) {
    console.error("Error creating participant:", error);
    return NextResponse.json(
      { error: "Failed to create participant" },
      { status: 500 }
    );
  }
}

// Function to determine winners based on score and submission time
async function determineWinners() {
  try {
    // Reset all winners first
    await Participant.updateMany({}, { isWinner: false, winnerCategory: null });
    
    // Get all participants sorted by score (descending) and submission time (ascending)
    const participants = await Participant.find({ completedAt: { $exists: true } })
      .sort({ score: -1, submissionTime: 1, completedAt: 1 });
    
    if (participants.length === 0) return;
    
    // Group participants by score
    const scoreGroups = new Map<number, typeof participants>();
    
    participants.forEach(participant => {
      const score = participant.score;
      if (!scoreGroups.has(score)) {
        scoreGroups.set(score, []);
      }
      scoreGroups.get(score)!.push(participant);
    });
    
    // Determine winners for each score group
    const winners: string[] = [];
    
    for (const [score, group] of scoreGroups) {
      if (group.length > 0) {
        // The first participant in each group (fastest submission time) is the winner
        const winner = group[0];
        winners.push(winner._id.toString());
        
        // Mark as winner
        await Participant.findByIdAndUpdate(winner._id, {
          isWinner: true,
          winnerCategory: score === Math.max(...scoreGroups.keys()) ? 'overall' : 'score_group'
        });
      }
    }
    
    console.log(`Determined ${winners.length} winners`);
    
  } catch (error) {
    console.error("Error determining winners:", error);
  }
}



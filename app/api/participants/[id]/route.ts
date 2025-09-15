import { NextResponse } from "next/server";
import { connectToDatabase } from "../../db";
import { Participant } from "../../models";
import mongoose from "mongoose";

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectToDatabase();
    
    const { id } = await params;
    console.log("Attempting to delete participant with ID:", id);
    
    if (!id) {
      return NextResponse.json({ error: "Participant ID is required" }, { status: 400 });
    }
    
    // Validate MongoDB ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      console.log("Invalid ObjectId format:", id);
      return NextResponse.json({ error: "Invalid participant ID format" }, { status: 400 });
    }
    
    const deleted = await Participant.findByIdAndDelete(id);
    
    if (!deleted) {
      console.log("Participant not found with ID:", id);
      return NextResponse.json({ error: "Participant not found" }, { status: 404 });
    }
    
    console.log("Successfully deleted participant:", deleted.name);
    return NextResponse.json({ message: "Participant deleted successfully" });
  } catch (error) {
    console.error("Failed to delete participant:", error);
    return NextResponse.json({ 
      error: "Failed to delete participant", 
      details: error instanceof Error ? error.message : "Unknown error" 
    }, { status: 500 });
  }
}

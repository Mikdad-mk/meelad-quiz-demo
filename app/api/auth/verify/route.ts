import { NextResponse } from "next/server";

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";

export async function GET(req: Request) {
  try {
    const isAuthenticated = req.headers.get("cookie")?.includes("admin-authenticated=true");
    
    if (!isAuthenticated) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      );
    }
    
    return NextResponse.json(
      { 
        valid: true, 
        user: { 
          username: ADMIN_USERNAME,
          role: "admin" 
        } 
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Authentication verification failed" },
      { status: 401 }
    );
  }
}

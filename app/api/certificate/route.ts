import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "../db";
import { Participant } from "../models";
import jsPDF from "jspdf";
import { createCanvas, loadImage } from "canvas";
import fs from "fs";
import path from "path";

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();
    
    const { email } = await req.json();
    
    if (!email) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }

    // Find participant by email
    const participant = await Participant.findOne({ email });
    
    if (!participant) {
      return NextResponse.json(
        { error: "Participant not found" },
        { status: 404 }
      );
    }

    if (!participant.completedAt) {
      return NextResponse.json(
        { error: "Participant has not completed the quiz" },
        { status: 400 }
      );
    }

    // Load the certificate template image
    const certificatePath = path.join(process.cwd(), 'public', 'meelad certificate.png');
    
    if (!fs.existsSync(certificatePath)) {
      throw new Error('Certificate template image not found');
    }

    // Create canvas to draw on the certificate image
    const img = await loadImage(certificatePath);
    const canvas = createCanvas(img.width, img.height);
    const ctx = canvas.getContext('2d');

    // Draw the certificate template as background (no text overlay)
    ctx.drawImage(img, 0, 0);

    // Convert canvas to image data
    const imageData = canvas.toBuffer('image/png');

    // Create PDF and add the modified certificate image
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    // Calculate dimensions to fit the image properly
    const pdfWidth = 297; // A4 landscape width in mm
    const pdfHeight = 210; // A4 landscape height in mm
    const imgAspectRatio = img.width / img.height;
    const pdfAspectRatio = pdfWidth / pdfHeight;

    let imgWidth, imgHeight, x, y;

    if (imgAspectRatio > pdfAspectRatio) {
      // Image is wider than PDF page
      imgWidth = pdfWidth;
      imgHeight = pdfWidth / imgAspectRatio;
      x = 0;
      y = (pdfHeight - imgHeight) / 2;
    } else {
      // Image is taller than PDF page
      imgHeight = pdfHeight;
      imgWidth = pdfHeight * imgAspectRatio;
      x = (pdfWidth - imgWidth) / 2;
      y = 0;
    }

    // Add the image to PDF
    pdf.addImage(imageData, 'PNG', x, y, imgWidth, imgHeight);

    // Generate PDF buffer
    const pdfBuffer = Buffer.from(pdf.output('arraybuffer'));

    // Return PDF as response
    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="meelad-certificate-${participant.name.replace(/\s+/g, '-')}.pdf"`,
        'Content-Length': pdfBuffer.length.toString(),
      },
    });

  } catch (error) {
    console.error("Error generating certificate:", error);
    return NextResponse.json(
      { error: "Failed to generate certificate" },
      { status: 500 }
    );
  }
}

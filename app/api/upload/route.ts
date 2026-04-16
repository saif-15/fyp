import { NextRequest, NextResponse } from "next/server";
import { uploadToS3 } from "@/lib/s3";
import { v4 as uuidv4 } from "uuid";

export const runtime = "nodejs";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
};

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const contentType = file.type;
    const ext = ALLOWED_TYPES[contentType];

    if (!ext) {
      return NextResponse.json(
        { error: "Unsupported file type. Only JPEG, PNG, GIF, WEBP allowed." },
        { status: 400 },
      );
    }

    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: "File too large. Maximum size is 10MB." },
        { status: 400 },
      );
    }

    const sessionId = (formData.get("sessionId") as string | null)?.trim() || uuidv4().replace(/-/g, "").slice(0, 12);
    const shortSession = sessionId.slice(0, 12);
    const imgId = uuidv4().replace(/-/g, "").slice(0, 8);

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const key = `uploads/session-${shortSession}-${imgId}.${ext}`;

    await uploadToS3(buffer, key, contentType);

    return NextResponse.json({ key });
  } catch (error) {
    console.error("Upload error:", error);

    // If S3 is not configured, return a mock key for local development
    if (
      !process.env.AWS_ACCESS_KEY_ID ||
      !process.env.S3_BUCKET_NAME
    ) {
      const mockKey = `uploads/session-${uuidv4().replace(/-/g, "").slice(0, 12)}.jpg`;
      return NextResponse.json({ key: mockKey, mock: true });
    }

    return NextResponse.json(
      { error: "Failed to upload file" },
      { status: 500 },
    );
  }
}

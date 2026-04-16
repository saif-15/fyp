import { NextRequest, NextResponse } from "next/server";
import { LambdaClient, InvokeCommand } from "@aws-sdk/client-lambda";

export const runtime = "nodejs";
export const maxDuration = 60;

const lambdaClient = new LambdaClient({
  region: process.env.AWS_REGION ?? "us-east-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "",
  },
});

const FUNCTION_NAME = process.env.LAMBDA_FUNCTION_NAME ?? "dfu-proxy-api";

export async function POST(req: NextRequest) {
  try {
    const { userPrompt, sessionId, imgKey } = await req.json() as {
      userPrompt: string;
      sessionId: string;
      imgKey?: string;
    };

    if (!userPrompt?.trim()) {
      return NextResponse.json({ error: "No prompt provided" }, { status: 400 });
    }

    const payload = {
      body: {
        session_id: sessionId,
        img_key: imgKey ?? "",
        user_prompt: userPrompt,
      },
    };

    const command = new InvokeCommand({
      FunctionName: FUNCTION_NAME,
      InvocationType: "RequestResponse",
      Payload: Buffer.from(JSON.stringify(payload)),
    });

    const lambdaResponse = await lambdaClient.send(command);

    if (lambdaResponse.FunctionError) {
      const errorDetail = lambdaResponse.Payload
        ? new TextDecoder().decode(lambdaResponse.Payload)
        : "Lambda function error";
      console.error("Lambda error:", errorDetail);
      return NextResponse.json({ error: "Lambda invocation failed" }, { status: 500 });
    }

    if (!lambdaResponse.Payload) {
      return NextResponse.json({ error: "Empty Lambda response" }, { status: 500 });
    }

    const raw = new TextDecoder().decode(lambdaResponse.Payload);
    const parsed = JSON.parse(raw);

    // Handle common Lambda response shapes:
    // { statusCode, body: "text" }  or  { body: { response: "text" } }  or  "text"
    let responseText: string;
    if (typeof parsed === "string") {
      responseText = parsed;
    } else if (typeof parsed.body === "string") {
      try {
        const innerBody = JSON.parse(parsed.body);
        responseText =
          innerBody.completion ?? innerBody.response ?? innerBody.message ?? innerBody.body ?? parsed.body;
      } catch {
        responseText = parsed.body;
      }
    } else if (typeof parsed.body === "object" && parsed.body !== null) {
      responseText =
        parsed.body.completion ?? parsed.body.response ?? parsed.body.message ?? JSON.stringify(parsed.body);
    } else {
      responseText =
        parsed.completion ?? parsed.response ?? parsed.message ?? JSON.stringify(parsed);
    }

    return new Response(responseText, {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { handleJsonStdioV1Execute } from "@/lib/execution/remote-sandbox";

export async function POST(request: Request): Promise<NextResponse> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    rawBody = null;
  }

  const handled = await handleJsonStdioV1Execute(rawBody, {
    remoteRunnerUrl: process.env.CODELEARN_REMOTE_SANDBOX_URL,
  });

  return NextResponse.json(handled.body, { status: handled.httpStatus });
}

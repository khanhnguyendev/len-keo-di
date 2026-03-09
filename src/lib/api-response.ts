import { NextResponse } from "next/server";

type ErrorResponseMeta = Record<string, unknown>;

export function errorResponse(
  status: number,
  code: string,
  message: string,
  meta?: ErrorResponseMeta,
) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
      },
      ...(meta ?? {}),
    },
    { status },
  );
}

import axios from "axios";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { email, password, token } = await request.json();

    const response = await axios.post(
      `${process.env.NEXT_PUBLIC_SERVER_URL}/auth/register`,
      { email, password, token }
    );

    // const responseCookies = response.headers["set-cookie"];
    // if (!responseCookies) {
    //   return;
    // }
    // const session = responseCookies[0].split(";")[0].split("=")[1];

    // cookies().set("session", session, {
    //   httpOnly: true,
    //   ...(process.env.NODE_ENV === "production" && {
    //     sameSite: "none",
    //     secure: true,
    //     domain: ".prunepayments.net",
    //     // domain: "prune-liard.vercel.app",
    //   }),
    // });

    return NextResponse.json({ ...response.data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (axios.isAxiosError(error)) {
      return NextResponse.json(
        { message: error.response?.data?.message || "Authentication service is unavailable" },
        { status: error.response?.status || 503, headers: { "Cache-Control": "no-store" } }
      );
    }
    console.error("Registration request failed", error);
    return NextResponse.json({ message: "Unable to process registration" }, { status: 500 });
  }
}

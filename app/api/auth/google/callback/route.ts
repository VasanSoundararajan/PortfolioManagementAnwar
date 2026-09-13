import { NextRequest, NextResponse } from "next/server";
import { exchangeCodeForTokens } from "@/lib/google-drive";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get("code");
    const error = searchParams.get("error");

    if (error) {
      return NextResponse.json(
        { error: `Google OAuth authorization denied: ${error}` },
        { status: 400 }
      );
    }

    if (!code) {
      return NextResponse.json(
        { error: "No authorization code received from Google." },
        { status: 400 }
      );
    }

    const tokenData = await exchangeCodeForTokens(code);

    // Return a clean HTML response explaining next steps
    return new NextResponse(
      `<!DOCTYPE html>
      <html>
        <head>
          <title>Google Drive Connected</title>
          <style>
            body { background: #09090b; color: #f4f4f5; font-family: system-ui, sans-serif; padding: 40px; }
            .card { max-width: 600px; margin: 0 auto; background: #18181b; padding: 32px; border-radius: 12px; border: 1px solid #27272a; }
            h2 { color: #8b5cf6; margin-top: 0; }
            code { background: #27272a; padding: 4px 8px; border-radius: 4px; font-size: 12px; word-break: break-all; }
            a { color: #a78bfa; text-decoration: none; }
          </style>
        </head>
        <body>
          <div class="card">
            <h2>Google Drive Successfully Authorized!</h2>
            <p>Your OAuth 2.0 authorization code was exchanged for an access and refresh token.</p>
            ${
              tokenData.refresh_token
                ? `<p><strong>Refresh Token:</strong><br><code>${tokenData.refresh_token}</code></p>
                   <p>Save this token into your <code>.env.local</code> as <code>GOOGLE_DRIVE_REFRESH_TOKEN</code> to maintain persistent connection.</p>`
                : `<p>Token is active. If you need a new refresh token in future, re-authorize with consent prompt.</p>`
            }
            <div style="margin-top: 24px;">
              <a href="/dashboard/projects">Return to Studio Manager &rarr;</a>
            </div>
          </div>
        </body>
      </html>`,
      {
        headers: { "Content-Type": "text/html" },
      }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Token exchange failed." },
      { status: 500 }
    );
  }
}

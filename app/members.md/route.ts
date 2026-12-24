import { membersMarkdown } from "@/lib/membersMarkdown";

// Build this feed once at build time, like /members.json
export const dynamic = "force-static";

/** Every member profile as plain Markdown, the easiest format for an AI assistant to read and quote */
export async function GET() {
  return new Response(membersMarkdown(), {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
}

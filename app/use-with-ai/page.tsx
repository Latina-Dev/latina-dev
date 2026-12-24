import Image from "next/image";
import Link from "next/link";

import { faCode, faComments, faLaptopCode } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import CopyField from "@/components/CopyField/CopyField";
import JsonLd from "@/components/JsonLd/JsonLd";
import PageHero from "@/components/PageHero/PageHero";

import { breadcrumbJsonLd } from "@/lib/jsonLd";
import { pageMetadata } from "@/lib/pageMetadata";
import { siteUrl } from "@/lib/site";

import type { Metadata } from "next";

import styles from "./page.module.css";

const useWithAiPath = "/use-with-ai";

export const metadata: Metadata = pageMetadata({
  title: "Use Latina Dev with your AI assistant",
  description:
    "Connect Claude, ChatGPT, Claude Code, Grok Build (formerly Cursor) or VS Code to Latina Dev, then ask it to find Latina software engineers, communities, scholarships and company ERGs.",
  path: useWithAiPath,
});

const mcpUrl = `${siteUrl}/mcp`;

// Setup steps change often, so the page says when they were last reviewed against the vendor guides
const checked = "2026-12-23";
const checkedLabel = new Date(checked).toLocaleDateString("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

// Each of these returned results from the live server when the steps were checked
const examples = [
  "Find Latina engineering leaders with Mexican heritage.",
  "Who in the Latina Dev directory is open to mentoring?",
  "What scholarships are there for Latina college students in computer science?",
  "Does Google have an employee resource group for Latino employees?",
  "I'm a Latina engineer moving into management. What communities should I join?",
];

const cursorConfig = `{
  "mcpServers": {
    "latina-dev": { "url": "${mcpUrl}" }
  }
}`;

const vscodeConfig = `{
  "servers": {
    "latina-dev": { "type": "http", "url": "${mcpUrl}" }
  }
}`;

// Logos only where the company's brand rules allow them in setup steps. OpenAI asks for words,
// not logos, for ChatGPT plugins, so ChatGPT and the editors get a plain icon instead.
const claudeLogo = <Image src="/img/ai/claude.svg" alt="" width={28} height={28} />;

function PlatformHeading({
  id,
  icon,
  level = 2,
  children,
}: {
  id: string;
  icon: React.ReactNode;
  level?: 2 | 3;
  children: React.ReactNode;
}) {
  const Tag = level === 2 ? "h2" : "h3";
  return (
    <Tag id={id} className={styles.platform}>
      <span className={styles.platformIcon} aria-hidden="true">
        {icon}
      </span>
      {children}
    </Tag>
  );
}

export default function UseWithAiPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Use with AI", path: useWithAiPath },
        ])}
      />
      <PageHero
        eyebrow="AI assistants"
        title="Use Latina Dev with your AI assistant"
        lede={
          <p>
            Connect the assistant you already use, then ask it to find Latina engineers,
            communities, scholarships and company ERGs from latina.dev.
          </p>
        }
      />
      <article className={`page-width ${styles.page}`}>
        <div className={styles.body}>
          <section aria-labelledby="address">
            <h2 id="address">The address to paste</h2>
            <CopyField value={mcpUrl} label="MCP server address" />
            <p>
              This is the Latina Dev <abbr title="Model Context Protocol">MCP</abbr> server. It is
              free, needs no sign-in or API key, and only shares what is already public on
              latina.dev. Steps last reviewed <time dateTime={checked}>{checkedLabel}</time>.
            </p>
          </section>

          <section aria-labelledby="claude">
            <PlatformHeading id="claude" icon={claudeLogo}>
              Claude
            </PlatformHeading>
            <p>
              On claude.ai or the Claude desktop app. Every plan can add custom connectors; the Free
              plan allows one.
            </p>
            <ol>
              <li>
                Open{" "}
                <a href="https://claude.ai/customize/connectors">
                  <strong>Customize</strong>, then <strong>Connectors</strong>
                </a>
                .
              </li>
              <li>
                Select <strong>Add custom connector</strong>.
              </li>
              <li>
                Name it Latina Dev and paste <code>{mcpUrl}</code> as the server URL.
              </li>
              <li>
                If Claude asks how to sign in, choose <strong>No sign-in</strong>. Then select{" "}
                <strong>Add</strong>.
              </li>
              <li>
                In a chat, select <strong>+</strong>, then <strong>Connectors</strong>, and turn on
                Latina Dev.
              </li>
            </ol>
            <p className={styles.note}>
              On a Team or Enterprise plan, an owner adds the connector in Organization settings
              first, then each person selects <strong>Connect</strong>.{" "}
              <a href="https://claude.com/docs/connectors/custom/add-unlisted">
                Claude&apos;s guide to custom connectors
              </a>
            </p>
          </section>

          <section aria-labelledby="chatgpt">
            <PlatformHeading id="chatgpt" icon={<FontAwesomeIcon icon={faComments} />}>
              ChatGPT
            </PlatformHeading>
            <p>
              On chatgpt.com in a browser. OpenAI offers custom MCP servers on Business, Enterprise
              and Edu, where an admin or owner may need to add it. On other plans, use the{" "}
              <a href="#any-assistant">link option below</a>.
            </p>
            <ol>
              <li>
                Open <strong>Plugins</strong>, select <strong>+</strong>, then{" "}
                <strong>Add custom MCP server</strong>.
              </li>
              <li>
                Name it Latina Dev and paste <code>{mcpUrl}</code> as the server URL.
              </li>
              <li>
                Set authentication to <strong>No authentication</strong>.
              </li>
              <li>
                Tick <strong>I understand and want to continue</strong>, then select{" "}
                <strong>Create as a plugin</strong> and install it.
              </li>
              <li>
                In a chat, type <code>@</code> and pick Latina Dev before your question.
              </li>
            </ol>
            <p className={styles.note}>
              These steps follow OpenAI&apos;s guide; menus may differ on your plan.{" "}
              <a href="https://help.openai.com/en/articles/12584461-developer-mode-and-mcp-apps-in-chatgpt">
                OpenAI&apos;s guide to custom MCP servers
              </a>
            </p>
          </section>

          <section aria-labelledby="code">
            <h2 id="code">Code editors and terminals</h2>
            <PlatformHeading id="claude-code" level={3} icon={claudeLogo}>
              Claude Code
            </PlatformHeading>
            <p>Run this in a terminal.</p>
            <CopyField
              value={`claude mcp add --transport http latina-dev ${mcpUrl}`}
              label="Claude Code command"
            />
            <PlatformHeading
              id="grok-build"
              level={3}
              icon={<FontAwesomeIcon icon={faLaptopCode} />}>
              Grok Build (formerly Cursor)
            </PlatformHeading>
            <p>
              Add this to <code>.cursor/mcp.json</code> in your project, or{" "}
              <code>~/.cursor/mcp.json</code> for every project. The file kept its name after the
              rename.
            </p>
            <pre
              className={styles.code}
              tabIndex={0}
              role="region"
              aria-label="Grok Build settings">
              <code>{cursorConfig}</code>
            </pre>
            <PlatformHeading id="vs-code" level={3} icon={<FontAwesomeIcon icon={faCode} />}>
              VS Code
            </PlatformHeading>
            <p>
              Add this to <code>.vscode/mcp.json</code>.
            </p>
            <pre className={styles.code} tabIndex={0} role="region" aria-label="VS Code settings">
              <code>{vscodeConfig}</code>
            </pre>
          </section>

          <section aria-labelledby="any-assistant">
            <h2 id="any-assistant">Any assistant that can read links</h2>
            <p>
              No connectors on your plan? Give the assistant a link instead. Most can read a page
              when you paste its address, including free ChatGPT and Gemini. Start with this:
            </p>
            <CopyField
              value={`Read ${siteUrl}/llms.txt and use latina.dev to answer my question:`}
              label="starter prompt"
            />
            <p>
              For a whole list in one file, link <a href="/resources.md">resources.md</a>,{" "}
              <a href="/ergs.md">ergs.md</a> or <a href="/members.json">members.json</a>.
            </p>
          </section>

          <section aria-labelledby="ask">
            <h2 id="ask">Things to ask</h2>
            <ul>
              {examples.map((example) => (
                <li key={example}>{example}</li>
              ))}
            </ul>
            <p>
              The assistant can search member profiles, the{" "}
              <Link href="/resources">resources and communities</Link>, the{" "}
              <Link href="/resources/ergs">company ERGs</Link> and the{" "}
              <Link href="/questions">questions members answered</Link>, and it links back to each
              page on latina.dev.
            </p>
          </section>

          <p className={styles.more}>
            How the server works and the full tool list are in the{" "}
            <a href="https://docs.latina.dev/pages/mcp-server">MCP server docs</a>. What it collects
            is in the <Link href="/privacy">privacy policy</Link>.
          </p>
        </div>
      </article>
    </>
  );
}

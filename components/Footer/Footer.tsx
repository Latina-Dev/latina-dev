import Image from "next/image";
import Link from "next/link";

import { joinLabel, joinPath } from "@/lib/join";

import styles from "./Footer.module.css";

const links = [
  { href: "https://github.com/Latina-Dev/latina-dev", label: "GitHub", external: true },
  { href: "https://www.linkedin.com/company/latina-dev/", label: "LinkedIn", external: true },
  { href: joinPath, label: joinLabel },
  { href: "/profile", label: "Edit your profile" },
  { href: "/writing", label: "Member writing" },
  { href: "/use-with-ai", label: "Use with AI" },
  { href: "https://docs.latina.dev", label: "Contribute", external: true },
  {
    href: "https://6472ce8643c60096810af8c0-xxywyuqilq.chromatic.com/",
    label: "Storybook",
    external: true,
  },
  { href: "/built-with", label: "Built with" },
  {
    href: "https://github.com/Latina-Dev/latina-dev/blob/main/.github/CODE_OF_CONDUCT.md",
    label: "Code of conduct",
    external: true,
  },
];

// Plain links in the page body, because agents find llms.txt by following links, not by guessing the path.
// These are text and JSON routes, not pages, so they use <a> to keep the router from prefetching them.
const agentLinks = [
  { href: "/llms.txt", label: "llms.txt" },
  { href: "/resources.md", label: "Resources (Markdown)" },
  { href: "/members.json", label: "Members (JSON)" },
  { href: "https://docs.latina.dev/pages/mcp-server", label: "MCP server", external: true },
];

const Footer = () => {
  return (
    <footer className={styles.footer}>
      <div className={`page-width ${styles.inner}`}>
        <div className={styles.tagline}>
          <Image src="/img/logos/owl-mark.svg" alt="" width={12} height={24} />
          <span>
            Open source. Contributions welcome.{" "}
            <a
              href="https://github.com/Latina-Dev/latina-dev"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.star}>
              Star us on GitHub
            </a>{" "}
            to help us qualify for open source programs.
          </span>
        </div>
        <nav aria-label="Footer" className={styles.links}>
          {links.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              {link.label}
            </Link>
          ))}
        </nav>
        <nav aria-labelledby="footer-agents-label" className={styles.agents}>
          <span id="footer-agents-label" className={styles.agentsLabel}>
            For AI agents
          </span>
          {agentLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              {link.label}
              {link.external ? (
                <span className={styles.visuallyHidden}> (opens in a new tab)</span>
              ) : null}
            </a>
          ))}
        </nav>
        <Link
          href="https://vercel.com?utm_source=latina-dev&utm_campaign=oss"
          aria-label="Powered by Vercel"
          target="_blank"
          rel="noopener noreferrer"
          className={styles.vercel}>
          <Image src="/img/logos/vercel.svg" alt="Powered by Vercel" width="159" height="33" />
        </Link>
      </div>
    </footer>
  );
};

export default Footer;

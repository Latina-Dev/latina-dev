"use client";

import { useEffect, useRef, useState } from "react";

import styles from "./CopyField.module.css";

interface Props {
  value: string;
  label: string; // what is copied, for screen readers, e.g. "MCP server address"
  multiline?: boolean; // keep line breaks and scroll sideways, for config files
}

const buttonText = { idle: "Copy", copied: "Copied", failed: "Copy failed" };

/** A read-only value with a button that copies it, such as the MCP server address */
export default function CopyField({ value, label, multiline = false }: Props) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    // Clear first so a second copy within the timeout is announced again
    setStatus("idle");
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
    } catch {
      // Clipboard access can be blocked; the value is still selectable in the field
      setStatus("failed");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus("idle"), 2500);
  };

  return (
    <div>
      <div className={multiline ? `${styles.field} ${styles.multiline}` : styles.field}>
        {multiline ? (
          // Focusable so keyboard users can scroll a long line into view
          <pre className={styles.block} tabIndex={0} role="region" aria-label={label}>
            <code>{value}</code>
          </pre>
        ) : (
          <code className={styles.value}>{value}</code>
        )}
        <button type="button" className={styles.button} onClick={copy}>
          {/* The name stays "Copy …" so screen readers hear the result once, from the status below */}
          <span aria-hidden="true">{buttonText[status]}</span>
          <span className={styles.srOnly}>Copy {label}</span>
        </button>
      </div>
      {/* Hidden unless the copy fails, when sighted users need the fallback too */}
      <p role="status" className={status === "failed" ? styles.hint : styles.srOnly}>
        {status === "copied" && `${label} copied`}
        {status === "failed" && "Couldn't copy. Select the text and copy it instead."}
      </p>
    </div>
  );
}

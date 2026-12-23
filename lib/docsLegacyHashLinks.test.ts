import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { runInNewContext } from "node:vm";

// docs/legacy-hash-links.js runs on every page of the Mintlify docs site. It sends old
// Docsify links like /#/pages/<name>?id=<anchor> to /pages/<name>#<anchor>.
const script = readFileSync(new URL("../docs/legacy-hash-links.js", import.meta.url), "utf8");

/** Where the script sends a visitor who opens the docs with this hash, or null */
function redirectFor(hash: string): string | null {
  let target: string | null = null;
  const location = {
    hash,
    replace: (url: string) => {
      target = url;
    },
  };
  runInNewContext(script, { window: { location } });
  return target;
}

describe("docs legacy hash links", () => {
  it("sends old Docsify page links to the same page", () => {
    assert.equal(redirectFor("#/pages/getting-started"), "/pages/getting-started");
    assert.equal(redirectFor("#/pages/opening-pr?id=a-good-pr"), "/pages/opening-pr#a-good-pr");
    assert.equal(redirectFor("#/pages/mcp-server.md"), "/pages/mcp-server");
  });

  it("sends the old home page to the new one", () => {
    assert.equal(redirectFor("#/"), "/");
    assert.equal(redirectFor("#/README"), "/");
  });

  it("leaves ordinary anchors alone", () => {
    assert.equal(redirectFor(""), null);
    assert.equal(redirectFor("#tools"), null);
  });

  it("never sends visitors to another site", () => {
    for (const hash of [
      "#//example.com",
      "#/\\example.com",
      "#/https://example.com",
      "#/pages/x?id=a/../../example.com",
      "#/javascript:alert(1)",
    ]) {
      assert.equal(redirectFor(hash), null, hash);
    }
  });
});

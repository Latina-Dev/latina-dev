import type { Meta, StoryObj } from "@storybook/nextjs";

import CopyField from "./CopyField";

const meta: Meta = {
  title: "CopyField",
  component: CopyField,
  tags: ["autodocs"],
};

export default meta;

type Story = StoryObj;

export const McpAddress: Story = {
  args: {
    value: "https://latina.dev/mcp",
    label: "MCP server address",
  },
};

export const ConfigFile: Story = {
  args: {
    value: `{
  "mcpServers": {
    "latina-dev": { "url": "https://latina.dev/mcp" }
  }
}`,
    label: "Cursor settings",
    multiline: true,
  },
};

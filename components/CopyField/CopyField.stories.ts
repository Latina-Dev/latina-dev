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

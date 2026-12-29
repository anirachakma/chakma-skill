import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(fs.readFileSync(path.join(dir, "../data/chakma.json"), "utf8"));

const server = new Server({ name: "chakma", version: "1.0.0" }, { capabilities: { tools: {} } });

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    { name: "chakma_search", description: "Search Chakma entries by Chakma or English word", inputSchema: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } },
    { name: "chakma_list", description: "List Chakma entries", inputSchema: { type: "object", properties: { limit: { type: "number" } } } },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args } = req.params;
  let result;
  if (name === "chakma_search") {
    const q = (args.query || "").toLowerCase();
    result = data.filter(d => d.chakma.toLowerCase().includes(q) || d.english.toLowerCase().includes(q));
  } else if (name === "chakma_list") {
    result = data.slice(0, args.limit || 50);
  } else {
    result = { error: "unknown tool" };
  }
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

await server.connect(new StdioServerTransport());

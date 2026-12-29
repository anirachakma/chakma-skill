# Chakma Language Skill for AI Agents

Install this skill and any AI agent can speak Chakma — using the live
Chakma Language Database (376 Makson-taught entries), never inventing forms.

## Install (Claude Code / AI agents with skills)

```bash
git clone https://github.com/anirachakma/chakma-skill.git
cp -r chakma-skill/skills/chakma-language ~/.claude/skills/
```

Then just talk: the agent loads the skill and replies in Chakma
(Roman characters, English meaning in brackets).

## Install (any AI chat — ChatGPT, Gemini, Claude web)

Copy the full skill and paste it into the chat:
`skills/chakma-language/SKILL.md` — it contains the whole database,
so it works even without internet/API access.

## Live API

- Base: https://zbmvjdasxbtynwpxszil.supabase.co
- Publishable key: sb_publishable_AbQei2var1HbAxVTT1lj-Q_SROjq_RR
- Search: `GET /rest/v1/chakma_entries?select=chakma,english&chakma=ilike.*WORD*`
  with header `apikey: <key>`

## MCP server

```bash
cd mcp && npm install && npm start
```

Tools: `chakma_search`, `chakma_translate`, `chakma_list`.
Add to your agent's MCP config:

```json
{
  "mcpServers": {
    "chakma": { "command": "node", "args": ["path/to/chakma-skill/mcp/server.js"] }
  }
}
```

## Rules
Roman Chakma only. English meanings only. Never invent a form.
Makson-taught forms are the authority. If not in the database, say so.

Made by MAXNEX Studio. Database: Supabase + Firebase (chakma-language).

## Connected: Supabase + Firebase
- `config.json` — Supabase URL/publishable key + Firebase project config
- `scripts/sync.mjs` — sync `data/chakma.json` to Supabase, check Firebase
- `.github/workflows/sync.yml` — GitHub Actions runs sync on every push
- Write sync needs repo Secrets: `SUPABASE_SERVICE_KEY`, `FIREBASE_TOKEN`

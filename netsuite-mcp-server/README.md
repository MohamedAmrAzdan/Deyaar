# NetSuite MCP Server

A Model Context Protocol (MCP) server for integrating with NetSuite locally.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure NetSuite credentials:
   - Copy `.env.example` to `.env`
   - Fill in your NetSuite account details

3. Run the server:
```bash
npm start
```

## Available Tools

- `netsuite_search` - Search NetSuite records
- `netsuite_get_record` - Get a specific record by ID
- `netsuite_create_record` - Create new records
- `netsuite_update_record` - Update existing records
- `netsuite_execute_script` - Execute NetSuite RESTlets

## Configuration in Claude Desktop

Add to your Claude Desktop config:

```json
{
  "mcpServers": {
    "netsuite": {
      "command": "node",
      "args": ["D:\\SynologyDrive\\Work\\WebstormProjects (2)\\DCM-Production\\netsuite-mcp-server\\mcp-server.js"]
    }
  }
}
```

## Next Steps

1. Implement actual NetSuite API calls using OAuth 1.0
2. Add error handling and validation
3. Create a RESTlet in NetSuite to handle requests
4. Add more NetSuite-specific tools as needed

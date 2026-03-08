# NetSuite MCP Server Setup Guide

## Step 1: Install Dependencies

```bash
cd netsuite-mcp-server
npm install
```

## Step 2: Deploy RESTlet to NetSuite

1. Go to **Documents > Files > SuiteScripts** in NetSuite
2. Create a new folder (e.g., `MCP`)
3. Upload `netsuite-restlet.js` to this folder
4. Go to **Customization > Scripting > Scripts > New**
5. Select the uploaded file
6. Create a Script Record:
   - **Name**: MCP RESTlet
   - **ID**: customscript_mcp_restlet
7. Create a Deployment:
   - **Status**: Released
   - **Log Level**: Debug (for testing)
   - **Audience**: All Roles (or specific roles)
   - Note the **Deployment ID** (e.g., customdeploy_mcp_restlet)
8. Copy the **External URL** from the deployment

## Step 3: Create Token-Based Authentication

1. Go to **Setup > Users/Roles > Access Tokens > New**
2. Select Application Name (create Integration Record first if needed)
3. For Integration Record:
   - Go to **Setup > Integration > Manage Integrations > New**
   - Name: MCP Integration
   - Note the **Consumer Key** and **Consumer Secret**
   - Check **Token-Based Authentication**
   - Save
4. Create Access Token:
   - User: Your user
   - Role: Administrator (or role with script access)
   - Note the **Token ID** and **Token Secret**

## Step 4: Configure Environment

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Edit `.env` with your NetSuite credentials:

```env
NETSUITE_ACCOUNT_ID=1234567
NETSUITE_CONSUMER_KEY=your_consumer_key_from_integration
NETSUITE_CONSUMER_SECRET=your_consumer_secret_from_integration
NETSUITE_TOKEN_ID=your_token_id
NETSUITE_TOKEN_SECRET=your_token_secret
NETSUITE_RESTLET_URL=https://1234567.restlets.api.netsuite.com/app/site/hosting/restlet.nl?script=123&deploy=1
```

## Step 5: Configure Claude Desktop

Edit Claude Desktop config:
- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`
- **Mac**: `~/Library/Application Support/Claude/claude_desktop_config.json`

Add this configuration:

```json
{
  "mcpServers": {
    "netsuite": {
      "command": "node",
      "args": ["D:\\SynologyDrive\\Work\\WebstormProjects (2)\\DCM-Production\\netsuite-mcp-server\\mcp-server.js"],
      "env": {
        "NETSUITE_ACCOUNT_ID": "your_account_id",
        "NETSUITE_CONSUMER_KEY": "your_consumer_key",
        "NETSUITE_CONSUMER_SECRET": "your_consumer_secret",
        "NETSUITE_TOKEN_ID": "your_token_id",
        "NETSUITE_TOKEN_SECRET": "your_token_secret",
        "NETSUITE_RESTLET_URL": "your_restlet_url"
      }
    }
  }
}
```

## Step 6: Test the Connection

1. Restart Claude Desktop
2. Test with commands like:
   - "Get execution logs for script customscript_my_script"
   - "Execute SQL: SELECT id, name FROM customer LIMIT 10"
   - "Search for customers with status Active"

## Troubleshooting

### Authentication Errors
- Verify Consumer Key/Secret and Token ID/Secret are correct
- Check that the Integration Record has Token-Based Authentication enabled
- Ensure the Access Token is not expired

### RESTlet Errors
- Check RESTlet deployment status is "Released"
- Verify the External URL is correct
- Check Script Execution Log in NetSuite for errors

### Permission Errors
- Ensure the role has permissions to access records/scripts
- Grant "SuiteQL" permission for SQL queries
- Grant "Log in using Access Tokens" permission

## Available Tools

1. **netsuite_search** - Search records
2. **netsuite_get_record** - Get record by ID
3. **netsuite_create_record** - Create new record
4. **netsuite_update_record** - Update existing record
5. **netsuite_get_execution_logs** - Get script logs
6. **netsuite_execute_sql** - Execute SuiteQL queries
7. **netsuite_read_script** - Read script file content

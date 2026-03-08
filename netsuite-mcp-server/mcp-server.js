#!/usr/bin/env node

/**
 * MCP Server for NetSuite Integration
 * Runs locally and provides tools to interact with NetSuite
 */

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} = require('@modelcontextprotocol/sdk/types.js');
const path = require('path');
const NetSuiteAuth = require('./netsuite-auth.js');
require('dotenv').config({ path: path.join(__dirname, '.env') });

// NetSuite configuration (load from environment or config file)
const NETSUITE_CONFIG = {
  accountId: process.env.NETSUITE_ACCOUNT_ID || '',
  consumerKey: process.env.NETSUITE_CONSUMER_KEY || '',
  consumerSecret: process.env.NETSUITE_CONSUMER_SECRET || '',
  tokenId: process.env.NETSUITE_TOKEN_ID || '',
  tokenSecret: process.env.NETSUITE_TOKEN_SECRET || '',
  restletUrl: process.env.NETSUITE_RESTLET_URL || ''
};

class NetSuiteMCPServer {
  constructor() {
    this.nsAuth = new NetSuiteAuth(NETSUITE_CONFIG);
    this.server = new Server(
      {
        name: 'netsuite-mcp-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupHandlers();
  }

  setupHandlers() {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        {
          name: 'netsuite_search',
          description: 'Search NetSuite records using saved search or custom filters',
          inputSchema: {
            type: 'object',
            properties: {
              recordType: {
                type: 'string',
                description: 'NetSuite record type (e.g., customer, invoice, salesorder)',
              },
              filters: {
                type: 'array',
                description: 'Search filters',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    operator: { type: 'string' },
                    values: { type: 'array', items: { type: 'string' } }
                  }
                }
              },
              columns: {
                type: 'array',
                description: 'Columns to return',
                items: { type: 'string' }
              }
            },
            required: ['recordType'],
          },
        },
        {
          name: 'netsuite_get_record',
          description: 'Get a specific NetSuite record by ID',
          inputSchema: {
            type: 'object',
            properties: {
              recordType: {
                type: 'string',
                description: 'NetSuite record type',
              },
              recordId: {
                type: 'string',
                description: 'Record internal ID',
              },
            },
            required: ['recordType', 'recordId'],
          },
        },
        {
          name: 'netsuite_create_record',
          description: 'Create a new NetSuite record',
          inputSchema: {
            type: 'object',
            properties: {
              recordType: {
                type: 'string',
                description: 'NetSuite record type',
              },
              fields: {
                type: 'object',
                description: 'Record fields and values',
              },
            },
            required: ['recordType', 'fields'],
          },
        },
        {
          name: 'netsuite_update_record',
          description: 'Update an existing NetSuite record',
          inputSchema: {
            type: 'object',
            properties: {
              recordType: {
                type: 'string',
                description: 'NetSuite record type',
              },
              recordId: {
                type: 'string',
                description: 'Record internal ID',
              },
              fields: {
                type: 'object',
                description: 'Fields to update',
              },
            },
            required: ['recordType', 'recordId', 'fields'],
          },
        },
        {
          name: 'netsuite_execute_script',
          description: 'Execute a NetSuite RESTlet or script',
          inputSchema: {
            type: 'object',
            properties: {
              scriptId: {
                type: 'string',
                description: 'Script ID',
              },
              deploymentId: {
                type: 'string',
                description: 'Deployment ID',
              },
              method: {
                type: 'string',
                enum: ['GET', 'POST', 'PUT', 'DELETE'],
                description: 'HTTP method',
              },
              payload: {
                type: 'object',
                description: 'Request payload',
              },
            },
            required: ['scriptId', 'deploymentId', 'method'],
          },
        },
        {
          name: 'netsuite_get_execution_logs',
          description: 'Retrieve execution logs from NetSuite for debugging scripts',
          inputSchema: {
            type: 'object',
            properties: {
              scriptId: {
                type: 'string',
                description: 'Script ID to filter logs',
              },
              logType: {
                type: 'string',
                enum: ['DEBUG', 'AUDIT', 'ERROR', 'EMERGENCY', 'ALL'],
                description: 'Type of logs to retrieve',
              },
              startDate: {
                type: 'string',
                description: 'Start date for log search (ISO format)',
              },
              endDate: {
                type: 'string',
                description: 'End date for log search (ISO format)',
              },
              limit: {
                type: 'number',
                description: 'Maximum number of logs to return (default: 100)',
              },
            },
            required: ['scriptId'],
          },
        },
        {
          name: 'netsuite_execute_sql',
          description: 'Execute SuiteQL queries in NetSuite',
          inputSchema: {
            type: 'object',
            properties: {
              query: {
                type: 'string',
                description: 'SuiteQL query to execute',
              },
              limit: {
                type: 'number',
                description: 'Maximum number of results to return',
              },
            },
            required: ['query'],
          },
        },
        {
          name: 'netsuite_read_script',
          description: 'Read and retrieve a NetSuite script file content',
          inputSchema: {
            type: 'object',
            properties: {
              scriptPath: {
                type: 'string',
                description: 'File path in File Cabinet (e.g., /SuiteScripts/myScript.js)',
              },
              scriptId: {
                type: 'string',
                description: 'Script ID if reading by ID instead of path',
              },
            },
          },
        },
        {
          name: 'netsuite_get_system_information',
          description: 'Get NetSuite system information including account, user, script runtime, and session details',
          inputSchema: {
            type: 'object',
            properties: {},
          },
        },
      ],
    }));

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;
      console.log(`Received request for tool "${name}":`, args);

      try {
        switch (name) {
          case 'netsuite_search':
            return await this.handleSearch(args);
          case 'netsuite_get_record':
            return await this.handleGetRecord(args);
          case 'netsuite_create_record':
            return await this.handleCreateRecord(args);
          case 'netsuite_update_record':
            return await this.handleUpdateRecord(args);
          case 'netsuite_execute_script':
            return await this.handleExecuteScript(args);
          case 'netsuite_get_execution_logs':
            return await this.handleGetExecutionLogs(args);
          case 'netsuite_execute_sql':
            return await this.handleExecuteSQL(args);
          case 'netsuite_read_script':
            return await this.handleReadScript(args);
          case 'netsuite_get_system_information':
            return await this.handleGetSystemInformation(args);
          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `Error: ${error.message}`,
            },
          ],
          isError: true,
        };
      }
    });
  }

  async handleSearch(args) {
    const { recordType, filters, columns } = args;

    try {
      const result = await this.nsAuth.callRESTlet('search', {
        recordType,
        filters,
        columns
      });

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  }

  async handleGetRecord(args) {
    const result = await this.nsAuth.callRESTlet('getRecord', args);
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    };
  }

  async handleCreateRecord(args) {
    const result = await this.nsAuth.callRESTlet('createRecord', args);
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    };
  }

  async handleUpdateRecord(args) {
    const result = await this.nsAuth.callRESTlet('updateRecord', args);
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    };
  }

  async handleExecuteScript(args) {
    // For direct RESTlet calls, use different endpoint
    const { scriptId, deploymentId, method, payload } = args;
    return {
      content: [{
        type: 'text',
        text: 'Direct script execution not yet implemented. Use netsuite_search, netsuite_execute_sql, etc.'
      }],
    };
  }

  async handleGetExecutionLogs(args) {
    const result = await this.nsAuth.callRESTlet('getExecutionLogs', args);
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    };
  }

  async handleExecuteSQL(args) {
    const result = await this.nsAuth.callRESTlet('executeSQL', args);
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    };
  }

  async handleReadScript(args) {
    const result = await this.nsAuth.callRESTlet('readScript', args);
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    };
  }

  async handleGetSystemInformation(args) {
    const result = await this.nsAuth.callRESTlet('getSystemInformation', args);
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    };
  }

  async run() {
    const transport = new StdioServerTransport();
    console.log('Starting NetSuite MCP Server...'+ this.server.connect(transport));
    await this.server.connect(transport);
    console.error('NetSuite MCP Server running on stdio');
  }
}

// Start the server
const server = new NetSuiteMCPServer();
const transport = new StdioServerTransport();
server.server.connect(transport).catch((error) => {'error:'+error})
console.log(transport)

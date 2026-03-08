/**
 * HTTP Server for NetSuite RESTlet Access
 * Provides browser-accessible endpoints for testing NetSuite connection
 */

const express = require('express');
const NetSuiteAuth = require('./netsuite-auth.js');
require('dotenv').config();

const app = express();
app.use(express.json());

const NETSUITE_CONFIG = {
  accountId: process.env.NETSUITE_ACCOUNT_ID || '',
  consumerKey: process.env.NETSUITE_CONSUMER_KEY || '',
  consumerSecret: process.env.NETSUITE_CONSUMER_SECRET || '',
  tokenId: process.env.NETSUITE_TOKEN_ID || '',
  tokenSecret: process.env.NETSUITE_TOKEN_SECRET || '',
  restletUrl: process.env.NETSUITE_RESTLET_URL || ''
};

const nsAuth = new NetSuiteAuth(NETSUITE_CONFIG);

// Logging middleware
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.url}`);
  console.log('Headers:', JSON.stringify(req.headers, null, 2));
  if (req.body && Object.keys(req.body).length > 0) {
    console.log('Body:', JSON.stringify(req.body, null, 2));
  }
  next();
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'NetSuite HTTP Server',
    endpoints: {
      '/': 'This help message',
      '/tools': 'GET - List available tools',
      '/search': 'POST - Search NetSuite records',
      '/record/:id': 'GET - Get a specific record',
      '/record': 'POST - Create a record',
      '/record/:id': 'PUT - Update a record',
      '/sql': 'POST - Execute SuiteQL query',
      '/logs': 'GET - Get execution logs',
      '/script': 'GET - Read script content'
    }
  });
});

// Get available tools
app.get('/tools', async (req, res) => {
  console.log('\n=== GET /tools ===');
  try {
    const result = await nsAuth.callRESTlet('getTools', {});
    console.log('Response:', JSON.stringify(result, null, 2));
    res.json(result);
  } catch (error) {
    console.error('Error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Search records
app.post('/search', async (req, res) => {
  console.log('\n=== POST /search ===');
  try {
    const { recordType, filters, columns } = req.body;
    const result = await nsAuth.callRESTlet('search', {
      recordType,
      filters: filters || [],
      columns: columns || []
    });
    console.log('Response:', JSON.stringify(result, null, 2));
    res.json(result);
  } catch (error) {
    console.error('Error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Get record by ID
app.get('/record/:recordType/:id', async (req, res) => {
  console.log(`\n=== GET /record/${req.params.recordType}/${req.params.id} ===`);
  try {
    const result = await nsAuth.callRESTlet('getRecord', {
      recordType: req.params.recordType,
      recordId: req.params.id
    });
    console.log('Response:', JSON.stringify(result, null, 2));
    res.json(result);
  } catch (error) {
    console.error('Error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Create record
app.post('/record', async (req, res) => {
  console.log('\n=== POST /record ===');
  try {
    const { recordType, fields } = req.body;
    const result = await nsAuth.callRESTlet('createRecord', {
      recordType,
      fields
    });
    console.log('Response:', JSON.stringify(result, null, 2));
    res.json(result);
  } catch (error) {
    console.error('Error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Update record
app.put('/record/:recordType/:id', async (req, res) => {
  console.log(`\n=== PUT /record/${req.params.recordType}/${req.params.id} ===`);
  try {
    const { fields } = req.body;
    const result = await nsAuth.callRESTlet('updateRecord', {
      recordType: req.params.recordType,
      recordId: req.params.id,
      fields
    });
    console.log('Response:', JSON.stringify(result, null, 2));
    res.json(result);
  } catch (error) {
    console.error('Error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Execute SuiteQL
app.post('/sql', async (req, res) => {
  console.log('\n=== POST /sql ===');
  try {
    const { query, limit } = req.body;
    const result = await nsAuth.callRESTlet('executeSQL', {
      query,
      limit
    });
    console.log('Response:', JSON.stringify(result, null, 2));
    res.json(result);
  } catch (error) {
    console.error('Error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Get execution logs
app.get('/logs/:scriptId', async (req, res) => {
  console.log(`\n=== GET /logs/${req.params.scriptId} ===`);
  try {
    const { logType, startDate, endDate, limit } = req.query;
    const result = await nsAuth.callRESTlet('getExecutionLogs', {
      scriptId: req.params.scriptId,
      logType: logType || 'ALL',
      startDate,
      endDate,
      limit: parseInt(limit) || 100
    });
    console.log('Response:', JSON.stringify(result, null, 2));
    res.json(result);
  } catch (error) {
    console.error('Error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Read script
app.get('/script', async (req, res) => {
  console.log('\n=== GET /script ===');
  try {
    const { scriptPath, scriptId } = req.query;
    const result = await nsAuth.callRESTlet('readScript', {
      scriptPath,
      scriptId
    });
    console.log('Response:', JSON.stringify(result, null, 2));
    res.json(result);
  } catch (error) {
    console.error('Error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Error handling
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({ error: error.message });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`\n=== NetSuite HTTP Server Started ===`);
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`\nAvailable endpoints:`);
  console.log(`  GET  http://localhost:${PORT}/`);
  console.log(`  GET  http://localhost:${PORT}/tools`);
  console.log(`  POST http://localhost:${PORT}/search`);
  console.log(`  GET  http://localhost:${PORT}/record/:recordType/:id`);
  console.log(`  POST http://localhost:${PORT}/record`);
  console.log(`  PUT  http://localhost:${PORT}/record/:recordType/:id`);
  console.log(`  POST http://localhost:${PORT}/sql`);
  console.log(`  GET  http://localhost:${PORT}/logs/:scriptId`);
  console.log(`  GET  http://localhost:${PORT}/script`);
  console.log(`\nAll requests and responses will be logged to console.\n`);
});

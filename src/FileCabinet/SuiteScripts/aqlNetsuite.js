const odbc = require('odbc');

async function runQuery() {
    try {
        // Replace 'NetSuiteDSN' with the name of your DSN, and include UID/PWD if needed
        const connectionString = 'DSN=5843142-SB2;UID=mohamed.amr@azdan.com;PWD=246813579kamal142002AZDAN@';
        const connection = await odbc.connect(connectionString);

        // Example SQL query — adjust the table name and fields based on NetSuite's data model
        const sqlQuery = `
      SELECT 
        customer.id, 
        customer.entityid, 
        customer.email, 
        customer.phone 
      FROM 
        customer
      WHERE 
        customer.status = 'ACTIVE'
      ORDER BY 
        customer.entityid
    `;

        const result = await connection.query(sqlQuery);
        console.log('Query Results:', result);

        await connection.close();
    } catch (error) {
        console.error('Error running query:', error);
    }
}

runQuery();

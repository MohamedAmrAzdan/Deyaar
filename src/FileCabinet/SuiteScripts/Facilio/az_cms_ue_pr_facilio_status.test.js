/**
 * Unit tests for az_cms_ue_pr_facilio_status.js
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */

// Mock NetSuite modules
const mockRecord = {
    Type: {
        PURCHASE_ORDER: 'purchaseorder'
    },
    submitFields: jest.fn()
};

const mockHttps = {
    post: jest.fn()
};

const mockSearch = {
    Type: {
        PURCHASE_ORDER: 'purchaseorder'
    },
    create: jest.fn()
};

const mockRuntime = {};

const mockQuery = {
    runSuiteQL: jest.fn()
};

const mockUrl = {};

const mockLog = {
    debug: jest.fn(),
    error: jest.fn()
};

// Mock global log object
global.log = mockLog;

// Mock the define function to capture NetSuite script behavior
global.define = jest.fn((dependencies, factory) => {
    // Return the factory result which would be { afterSubmit } in NetSuite
    return factory(mockRecord, mockHttps, mockSearch, mockRuntime, mockQuery, mockUrl);
});

// Mock module for Node.js environment to enable function exports
global.module = { exports: {} };

// Import the script - this will execute the define function and populate module.exports
const userEventScript = require('./az_cms_ue_pr_facilio_status.js');

describe('az_cms_ue_pr_facilio_status UserEvent Script', () => {
    let mockContext;
    let mockNewRecord;

    beforeEach(() => {
        // Reset all mocks
        jest.clearAllMocks();

        // Reset global log mock
        global.log = {
            debug: jest.fn(),
            error: jest.fn()
        };

        // Setup mock context
        mockContext = {
            type: 'edit',
            UserEventType: {
                EDIT: 'edit',
                CREATE: 'create',
                DELETE: 'delete'
            },
            newRecord: null
        };

        // Setup mock record
        mockNewRecord = {
            id: 123,
            getValue: jest.fn(),
            getLineCount: jest.fn(),
            getSublistValue: jest.fn()
        };

        mockContext.newRecord = mockNewRecord;
    });

    describe('afterSubmit function', () => {
        test('should return early if context type is not EDIT', () => {
            // Arrange
            mockContext.type = 'create';

            // Act
            userEventScript.afterSubmit(mockContext);

            // Assert
            expect(global.log.debug).toHaveBeenCalledWith('Facilio PR', 'create');
            expect(mockNewRecord.getValue).not.toHaveBeenCalled();
        });

        test('should return early if no facilioPRId', () => {
            // Arrange
            mockNewRecord.getValue.mockImplementation((field) => {
                if (field === 'status') return 'pending_approval';
                if (field === 'custbody_az_cms_pr_facilio_id') return null;
                return null;
            });

            // Act
            userEventScript.afterSubmit(mockContext);

            // Assert
            expect(mockNewRecord.getValue).toHaveBeenCalledWith('custbody_az_cms_pr_facilio_id');
            expect(global.log.debug).toHaveBeenCalledWith('Facilio PR facilioPRId', null);
        });

        test('should process successfully with valid data', () => {
            // Arrange
            const mockConfig = {
                api_url: 'https://api.facilio.ae/test',
                api_key: 'test-api-key'
            };

            const mockQueryResult = {
                asMappedResults: jest.fn().mockReturnValue([mockConfig])
            };

            const mockHttpsResponse = {
                body: JSON.stringify({ code: 0, data: {} })
            };

            mockNewRecord.getValue.mockImplementation((field) => {
                if (field === 'status') return 'pending_approval';
                if (field === 'custbody_az_cms_pr_facilio_id') return '456';
                return null;
            });

            mockNewRecord.getLineCount.mockReturnValue(0);
            mockQuery.runSuiteQL.mockReturnValue(mockQueryResult);
            mockHttps.post.mockReturnValue(mockHttpsResponse);

            // Act
            userEventScript.afterSubmit(mockContext);

            // Assert
            expect(mockQuery.runSuiteQL).toHaveBeenCalled();
            expect(mockHttps.post).toHaveBeenCalledWith({
                url: mockConfig.api_url,
                headers: {
                    'Content-Type': 'application/json',
                    'x-api-key': mockConfig.api_key,
                    'x-version': 'revive'
                },
                body: JSON.stringify({
                    id: 456,
                    data: {
                        netsuite_pr_status_purchaserequest: 'pending_approval',
                        pending_with_purchaserequest: "DCM manager"
                    },
                    moduleName: "purchaserequest"
                })
            });
        });

        test('should handle errors gracefully', () => {
            // Arrange
            mockNewRecord.getValue.mockImplementation(() => {
                throw new Error('Test error');
            });

            // Act
            userEventScript.afterSubmit(mockContext);

            // Assert
            expect(global.log.debug).toHaveBeenCalledWith('error in afterSubmit', expect.any(Error));
        });
    });

    describe('getPOData function', () => {
        test('should return null if PO already has Facilio ID', () => {
            // Arrange
            const mockSearchResult = {
                getValue: jest.fn().mockImplementation((field) => {
                    if (field === 'custbody_az_cms_po_facilio_id') return 'existing-facilio-id';
                    return 'test-value';
                }),
                id: 'po-123'
            };

            const mockSearchObj = {
                run: jest.fn().mockReturnValue({
                    getRange: jest.fn().mockReturnValue([mockSearchResult])
                })
            };

            mockSearch.create.mockReturnValue(mockSearchObj);

            // Act
            const result = userEventScript.getPOData(123);

            // Assert
            expect(result).toBeNull();
            expect(mockSearch.create).toHaveBeenCalledWith({
                type: mockSearch.Type.PURCHASE_ORDER,
                filters: [['internalid', 'is', 123]],
                columns: ['tranid', 'status', 'customform', 'custbody_az_cms_po_facilio_id']
            });
        });

        test('should return PO data object if PO has no Facilio ID', () => {
            // Arrange
            const mockSearchResult = {
                getValue: jest.fn().mockImplementation((field) => {
                    switch (field) {
                        case 'custbody_az_cms_po_facilio_id': return null;
                        case 'tranid': return 'PO-001';
                        case 'status': return 'pending_approval';
                        case 'customform': return 'form-123';
                        default: return 'test-value';
                    }
                }),
                id: 'po-123'
            };

            const mockSearchObj = {
                run: jest.fn().mockReturnValue({
                    getRange: jest.fn().mockReturnValue([mockSearchResult])
                })
            };

            mockSearch.create.mockReturnValue(mockSearchObj);

            // Act
            const result = userEventScript.getPOData(123);

            // Assert
            expect(result).toEqual({
                name: 'po-123',
                "po_referenceid_custom_purchaseorderdetails_1": 'PO-001',
                "netsuite_po_url_custom_purchaseorderdetails_1": 'https://5843142-sb2.app.netsuite.com/app/accounting/print/hotprint.nl?regular=T&formnumber=form-123&trantype=purchord&id=123&label=Purchase+Order&printtype=transaction',
                "netsuite_po_status_custom_purchaseorderdetails_1": 'pending_approval'
            });
        });

        test('should return null if no search results', () => {
            // Arrange
            const mockSearchObj = {
                run: jest.fn().mockReturnValue({
                    getRange: jest.fn().mockReturnValue([])
                })
            };

            mockSearch.create.mockReturnValue(mockSearchObj);

            // Act
            const result = userEventScript.getPOData(123);

            // Assert
            expect(result).toBeNull();
        });

        test('should handle errors gracefully', () => {
            // Arrange
            mockSearch.create.mockImplementation(() => {
                throw new Error('Search error');
            });

            // Act
            const result = userEventScript.getPOData(123);

            // Assert
            expect(global.log.debug).toHaveBeenCalledWith('error in get PO Data', expect.any(Error));
            expect(result).toBeUndefined();
        });
    });

    describe('getItemLevelPOs function', () => {
        test('should process items with linked orders successfully', async () => {
            // Arrange
            const prId = 123;
            const headers = { 'Content-Type': 'application/json' };

            mockNewRecord.getLineCount.mockReturnValue(1);
            mockNewRecord.getSublistValue.mockImplementation((params) => {
                if (params.fieldId === 'item') return 100;
                if (params.fieldId === 'linkedorder') return ['po-1'];
                return null;
            });

            // Mock search for getPOData
            const mockSearchResult = {
                getValue: jest.fn().mockImplementation((field) => {
                    switch (field) {
                        case 'custbody_az_cms_po_facilio_id': return null;
                        case 'tranid': return 'PO-001';
                        case 'status': return 'pending_approval';
                        case 'customform': return 'form-123';
                        default: return 'test-value';
                    }
                }),
                id: 'po-1'
            };

            const mockSearchObj = {
                run: jest.fn().mockReturnValue({
                    getRange: jest.fn().mockReturnValue([mockSearchResult])
                })
            };

            mockSearch.create.mockReturnValue(mockSearchObj);

            // Mock sendPOToFacilio response
            const mockFacilioResponse = {
                data: {
                    custom_purchaseorderdetails_1: {
                        id: 'facilio-id-123'
                    }
                }
            };

            mockHttps.post.mockReturnValue({
                body: JSON.stringify(mockFacilioResponse)
            });

            mockRecord.submitFields.mockReturnValue(true);

            // Act
            const result = await userEventScript.getItemLevelPOs(prId, mockNewRecord, headers);

            // Assert
            expect(mockNewRecord.getLineCount).toHaveBeenCalledWith({ sublistId: 'item' });
            expect(result).toEqual([]);
        });

        test('should handle errors gracefully', async () => {
            // Arrange
            mockNewRecord.getLineCount.mockImplementation(() => {
                throw new Error('Line count error');
            });

            // Act
            const result = await userEventScript.getItemLevelPOs(123, mockNewRecord, {});

            // Assert
            expect(global.log.debug).toHaveBeenCalledWith('error in POs list', expect.any(Error));
            expect(result).toBeUndefined();
        });
    });

    describe('submitPOFields function', () => {
        test('should submit PO fields successfully', () => {
            // Arrange
            const poId = '123';
            const fieldValues = { custbody_az_cms_po_facilio_id: 'facilio-123' };
            mockRecord.submitFields.mockReturnValue(true);

            // Act
            const result = userEventScript.submitPOFields(poId, fieldValues);

            // Assert
            expect(mockRecord.submitFields).toHaveBeenCalledWith({
                type: mockRecord.Type.PURCHASE_ORDER,
                id: 123,
                values: fieldValues
            });
            expect(global.log.debug).toHaveBeenCalledWith('PO Fields Updated', 'PO ID: 123, Fields: custbody_az_cms_po_facilio_id');
            expect(result).toBe(true);
        });

        test('should handle errors and log them', () => {
            // Arrange
            const poId = '123';
            const fieldValues = { custbody_az_cms_po_facilio_id: 'facilio-123' };
            const error = new Error('Submit fields error');
            mockRecord.submitFields.mockImplementation(() => {
                throw error;
            });

            // Act & Assert
            expect(() => {
                userEventScript.submitPOFields(poId, fieldValues);
            }).toThrow('Submit fields error');

            expect(global.log.error).toHaveBeenCalledWith(
                'Error submitting PO fields',
                'PO ID: 123, Fields: custbody_az_cms_po_facilio_id, Error: Submit fields error'
            );
        });
    });

    describe('sendToFacilio function', () => {
        test('should send data to Facilio successfully', () => {
            // Arrange
            const url = 'https://api.facilio.ae/test';
            const body = { test: 'data' };
            const headers = { 'Content-Type': 'application/json' };
            const mockResponse = { body: JSON.stringify({ code: 0, data: {} }) };

            mockHttps.post.mockReturnValue(mockResponse);

            // Act
            const result = userEventScript.sendToFacilio(url, body, headers);

            // Assert
            expect(mockHttps.post).toHaveBeenCalledWith({
                url,
                headers,
                body: JSON.stringify(body)
            });
            expect(global.log.debug).toHaveBeenCalledWith('Facilio Update Request', body);
            expect(global.log.debug).toHaveBeenCalledWith('Facilio Update Response', mockResponse.body);
            expect(result).toEqual({ code: 0, data: {} });
        });

        test('should handle errors gracefully', () => {
            // Arrange
            mockHttps.post.mockImplementation(() => {
                throw new Error('HTTP error');
            });

            // Act
            const result = userEventScript.sendToFacilio('url', {}, {});

            // Assert
            expect(global.log.debug).toHaveBeenCalledWith('error in sendToFacilio', expect.any(Error));
            expect(result).toBeUndefined();
        });
    });

    describe('sendPOToFacilio function', () => {
        test('should send PO data to Facilio successfully', () => {
            // Arrange
            const body = { data: { test: 'po-data' } };
            const headers = { 'Content-Type': 'application/json' };
            const mockResponse = {
                body: JSON.stringify({
                    data: {
                        custom_purchaseorderdetails_1: { id: 'facilio-123' }
                    }
                })
            };

            mockHttps.post.mockReturnValue(mockResponse);

            // Act
            const result = userEventScript.sendPOToFacilio(body, headers);

            // Assert
            expect(mockHttps.post).toHaveBeenCalledWith({
                url: 'https://app.facilio.ae/maintenance/api/v3/modules/custom_purchaseorderdetails_1',
                headers,
                body: JSON.stringify(body)
            });
            expect(result).toEqual({
                data: {
                    custom_purchaseorderdetails_1: { id: 'facilio-123' }
                }
            });
        });
    });

    describe('getAPIConfig function', () => {
        test('should retrieve API configuration successfully', () => {
            // Arrange
            const mockConfig = {
                api_key: 'test-key',
                api_url: 'https://api.facilio.ae'
            };
            const mockQueryResult = {
                asMappedResults: jest.fn().mockReturnValue([mockConfig])
            };

            mockQuery.runSuiteQL.mockReturnValue(mockQueryResult);

            // Act
            const result = userEventScript.getAPIConfig(15);

            // Assert
            expect(mockQuery.runSuiteQL).toHaveBeenCalledWith({
                query: expect.stringContaining('SELECT custrecord_az_dcm_facilio_config_key')
            });
            expect(global.log.debug).toHaveBeenCalledWith('Facilio Config', mockConfig);
            expect(result).toEqual(mockConfig);
        });

        test('should handle errors gracefully', () => {
            // Arrange
            mockQuery.runSuiteQL.mockImplementation(() => {
                throw new Error('Query error');
            });

            // Act
            const result = userEventScript.getAPIConfig(15);

            // Assert
            expect(global.log.debug).toHaveBeenCalledWith('error in getAPIConfig', expect.any(Error));
            expect(result).toBeUndefined();
        });
    });

    describe('buildHeaders function', () => {
        test('should build correct headers', () => {
            // Arrange
            const apiKey = 'test-api-key';

            // Act
            const result = userEventScript.buildHeaders(apiKey);

            // Assert
            expect(result).toEqual({
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'x-version': 'revive'
            });
        });
    });

    describe('Integration tests', () => {
        test('should handle complete workflow successfully', async () => {
            // Arrange
            const mockConfig = {
                api_key: 'test-key',
                api_url: 'https://api.facilio.ae'
            };

            const mockQueryResult = {
                asMappedResults: jest.fn().mockReturnValue([mockConfig])
            };

            const mockFacilioResponse = {
                body: JSON.stringify({ code: 0, data: {} })
            };

            const mockPOResponse = {
                body: JSON.stringify({
                    data: {
                        custom_purchaseorderdetails_1: { id: 'facilio-po-123' }
                    }
                })
            };

            mockNewRecord.getValue.mockImplementation((field) => {
                if (field === 'status') return 'approved';
                if (field === 'custbody_az_cms_pr_facilio_id') return '789';
                return null;
            });

            mockNewRecord.getLineCount.mockReturnValue(1);
            mockNewRecord.getSublistValue.mockImplementation((params) => {
                if (params.fieldId === 'item') return 100;
                if (params.fieldId === 'linkedorder') return ['po-1'];
                return null;
            });

            mockQuery.runSuiteQL.mockReturnValue(mockQueryResult);
            mockHttps.post
                .mockReturnValueOnce(mockFacilioResponse) // First call for PR status update
                .mockReturnValueOnce(mockPOResponse);     // Second call for PO creation

            const mockSearchResult = {
                getValue: jest.fn().mockImplementation((field) => {
                    switch (field) {
                        case 'custbody_az_cms_po_facilio_id': return null;
                        case 'tranid': return 'PO-001';
                        case 'status': return 'pending_receipt';
                        case 'customform': return 'form-123';
                        default: return 'test-value';
                    }
                }),
                id: 'po-1'
            };

            const mockSearchObj = {
                run: jest.fn().mockReturnValue({
                    getRange: jest.fn().mockReturnValue([mockSearchResult])
                })
            };

            mockSearch.create.mockReturnValue(mockSearchObj);
            mockRecord.submitFields.mockReturnValue(true);

            // Act
            await userEventScript.afterSubmit(mockContext);

            // Assert
            expect(mockHttps.post).toHaveBeenCalledTimes(2);
            expect(mockRecord.submitFields).toHaveBeenCalledWith({
                type: mockRecord.Type.PURCHASE_ORDER,
                id: parseInt('po-1'),
                values: { custbody_az_cms_po_facilio_id: 'facilio-po-123' }
            });
        });
    });
});

/**
 * Test setup file for NetSuite script testing
 * This file runs before all tests to set up the testing environment
 */

// Global test configuration
global.console = {
    ...console,
    // Suppress console logs during testing unless explicitly needed
    log: jest.fn(),
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
};

// Mock global NetSuite objects that might be referenced
global.nlapiGetContext = jest.fn();
global.nlapiGetUser = jest.fn();

// Set up default return values for common NetSuite functions
beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();

    // Reset global log mock
    global.log = {
        debug: jest.fn(),
        error: jest.fn(),
        audit: jest.fn(),
        emergency: jest.fn()
    };
});

// Custom matchers for NetSuite-specific testing
expect.extend({
    toBeValidNetSuiteId(received) {
        const pass = typeof received === 'string' || typeof received === 'number';
        return {
            message: () => `expected ${received} to be a valid NetSuite ID`,
            pass
        };
    },

    toBeValidFacilioResponse(received) {
        const pass = received && typeof received === 'object' && 'code' in received;
        return {
            message: () => `expected ${received} to be a valid Facilio API response`,
            pass
        };
    }
});

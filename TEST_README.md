# NetSuite Facilio Integration - Unit Tests

This repository contains comprehensive unit tests for the NetSuite-Facilio integration user event script (`az_cms_ue_pr_facilio_status.js`).

## Test Overview

The test suite covers all functions in the user event script:

- ✅ **afterSubmit** - Main entry point function
- ✅ **getPOData** - Retrieves purchase order data
- ✅ **getItemLevelPOs** - Processes line items and linked POs
- ✅ **submitPOFields** - Updates NetSuite PO records
- ✅ **sendToFacilio** - Sends PR status updates to Facilio
- ✅ **sendPOToFacilio** - Sends PO data to Facilio
- ✅ **getAPIConfig** - Retrieves API configuration
- ✅ **buildHeaders** - Constructs HTTP headers

## Setup Instructions

### 1. Install Dependencies

```bash
# Using npm
npm install --save-dev jest @types/jest

# Or using yarn
yarn add --dev jest @types/jest
```

### 2. Configure package.json

Add the following to your `package.json`:

```json
{
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage"
  },
  "jest": {
    "testEnvironment": "node",
    "collectCoverageFrom": [
      "src/FileCabinet/SuiteScripts/Facilio/*.js",
      "!**/*.test.js"
    ],
    "testMatch": [
      "**/*.test.js"
    ],
    "setupFilesAfterEnv": ["<rootDir>/test-setup.js"]
  }
}
```

## Running Tests

### Run All Tests
```bash
npm test
```

### Run Tests in Watch Mode
```bash
npm run test:watch
```

### Generate Coverage Report
```bash
npm run test:coverage
```

### Run Specific Test File
```bash
npx jest az_cms_ue_pr_facilio_status.test.js
```

### Run Tests with Verbose Output
```bash
npx jest --verbose
```

## Test Structure

### Test Categories

1. **Unit Tests**: Test individual functions in isolation
2. **Integration Tests**: Test complete workflows
3. **Error Handling**: Test error scenarios and edge cases
4. **Mock Validation**: Ensure proper interaction with NetSuite modules

### Mock Objects

The test suite includes comprehensive mocks for all NetSuite modules:

- `N/record` - Record operations
- `N/https` - HTTP requests
- `N/search` - Search functionality
- `N/runtime` - Runtime context
- `N/query` - SuiteQL queries
- `N/url` - URL utilities
- `log` - NetSuite logging

### Test Data

Tests use realistic data structures that match your actual NetSuite implementation:

```javascript
// Example test data
const mockPRRecord = {
  id: 123,
  getValue: (field) => {
    switch(field) {
      case 'status': return 'pending_approval';
      case 'custbody_az_cms_pr_facilio_id': return '456';
      default: return null;
    }
  }
};
```

## Coverage Goals

The test suite aims for:
- ✅ **Function Coverage**: 100% - All functions tested
- ✅ **Branch Coverage**: 90%+ - All major code paths
- ✅ **Line Coverage**: 85%+ - Most lines executed
- ✅ **Statement Coverage**: 90%+ - Most statements tested

## Test Scenarios Covered

### afterSubmit Function
- ✅ Early return for non-EDIT operations
- ✅ Early return when no Facilio PR ID
- ✅ Successful processing with valid data
- ✅ Error handling for exceptions

### getPOData Function
- ✅ Return null for POs with existing Facilio ID
- ✅ Return PO data object for new POs
- ✅ Handle empty search results
- ✅ Error handling for search failures

### API Functions
- ✅ Successful HTTP requests to Facilio
- ✅ Proper header construction
- ✅ JSON parsing of responses
- ✅ Error handling for network failures

### Record Operations
- ✅ Successful field updates
- ✅ Proper field validation
- ✅ Error logging and handling

## Best Practices

### Writing Additional Tests

When adding new tests:

1. **Follow the AAA Pattern**: Arrange, Act, Assert
2. **Use Descriptive Test Names**: Clearly describe what is being tested
3. **Mock External Dependencies**: Keep tests isolated
4. **Test Edge Cases**: Include error scenarios
5. **Validate Mock Interactions**: Ensure proper API calls

### Example Test Structure

```javascript
describe('functionName', () => {
  test('should handle specific scenario', () => {
    // Arrange
    const mockData = { /* test data */ };
    mockFunction.mockReturnValue(expectedValue);
    
    // Act
    const result = functionUnderTest(mockData);
    
    // Assert
    expect(result).toEqual(expectedResult);
    expect(mockFunction).toHaveBeenCalledWith(expectedArgs);
  });
});
```

## Debugging Tests

### Common Issues

1. **Mock Not Working**: Ensure mocks are cleared between tests
2. **Async Issues**: Use `await` for async functions
3. **NetSuite Module Errors**: Check mock implementations

### Debug Commands

```bash
# Run with debug output
npx jest --verbose --no-cache

# Run single test with debug
npx jest --testNamePattern="specific test name" --verbose
```

## CI/CD Integration

For continuous integration, add to your pipeline:

```yaml
- name: Run Tests
  run: |
    npm install
    npm test
    npm run test:coverage
```

## Contributing

When modifying the script:

1. Update corresponding tests
2. Ensure all tests pass
3. Maintain coverage levels
4. Add tests for new functionality

## Contact

For questions about the test suite, contact the development team.

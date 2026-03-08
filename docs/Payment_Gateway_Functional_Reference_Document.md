# Payment Gateway — Functional Reference Document

**Project:** Deyaar CMS — NetSuite Payment Gateway Integration
**Document Version:** 1.0
**Date:** 2026-03-08
**Status:** For Review & Sign-Off
**Prepared By:** Technical Team
**Audience:** Functional Consultants · Business Team · Contract Sign-Off

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [System Architecture Overview](#2-system-architecture-overview)
3. [Payment Channels](#3-payment-channels)
4. [Invoice Types](#4-invoice-types)
5. [Gateway Types](#5-gateway-types)
6. [End-to-End Payment Flow](#6-end-to-end-payment-flow)
7. [Tech Fee Functionality](#7-tech-fee-functionality)
8. [Maintenance Mode](#8-maintenance-mode)
9. [NetSuite Custom Records & Configuration](#9-netsuite-custom-records--configuration)
10. [Scripts & Deployments Inventory](#10-scripts--deployments-inventory)
11. [MIGS Interface Record (Payment Ledger)](#11-migs-interface-record-payment-ledger)
12. [Order Logs & Reconciliation](#12-order-logs--reconciliation)
13. [Manual Reprocessing & Recovery](#13-manual-reprocessing--recovery)
14. [Error Handling & Fail-Safe Behaviour](#14-error-handling--fail-safe-behaviour)
15. [API Contracts](#15-api-contracts)
16. [Validation Rules & Business Rules](#16-validation-rules--business-rules)
17. [Assumptions & Open Items](#17-assumptions--open-items)
18. [Glossary](#18-glossary)
19. [Sign-Off](#19-sign-off)

---

## 1. Executive Summary

The Deyaar Payment Gateway integration connects NetSuite CMS to the **Network International Payment Gateway** to enable online credit/debit card payments for property-related charges. The system is embedded entirely within NetSuite using SuiteScript 2.1 and supports multiple payment channels, building configurations, invoice types, and an optional technology fee split mechanism.

### Key Capabilities

| Capability | Description |
|---|---|
| Payment Initiation | Create payment orders via RESTlet API or Customer Portal |
| Checkout Redirect | Redirect customers to hosted Network International checkout page |
| Payment Callback | Automated processing of successful and failed payment responses |
| Tech Fee Split | Automatically split payments between main and tech-fee outlets |
| Maintenance Mode | Block payments per-building or globally with user-friendly messaging |
| Order Reconciliation | Cross-reference gateway order logs against NetSuite MIGS records |
| Manual Reprocessing | Reprocess failed or stuck payments from within NetSuite |

---

## 2. System Architecture Overview

```
+------------------------------------------------------------------+
|                        EXTERNAL SYSTEMS                          |
|  +------------------+        +-------------------------------+   |
|  |  DCM Mobile App  |        |  Network International        |   |
|  |  Customer Portal |        |  Payment Gateway (API)        |   |
|  +--------+---------+        +-------------+-----------------+   |
+-----------|--------------------------------|---------------------+
            | REST                           | HTTPS
            v                               v
+------------------------------------------------------------------+
|                      NETSUITE (SuiteScript 2.1)                  |
|                                                                  |
|  +-----------------+    +------------------+                     |
|  |  RESTlet        |    |  Suitelet        |                     |
|  |  (API Channel)  |    |  (Portal/Redirect)|                    |
|  +--------+--------+    +--------+---------+                     |
|           |                      |                               |
|           +-----------+----------+                               |
|                       v                                          |
|          +------------------------+                              |
|          |  Payment Gateway       |                              |
|          |  Module (Orchestrator) |                              |
|          +----------+-------------+                              |
|                     |                                            |
|   +-----------------+-------------------+                        |
|   v                 v                   v                        |
| +----------+  +------------+  +---------------------+           |
| | Factory  |  |Configuration|  |  Maintenance Service|           |
| | (Gateway |  |Service      |  |                     |           |
| | Type     |  |(Building &  |  |                     |           |
| | Select)  |  | Setup Config)|  |                    |           |
| +----+-----+  +------------+  +---------------------+           |
|      |                                                            |
|  +---+--------------------+                                       |
|  v                        v                                       |
| +------------+  +-------------------+                             |
| | Normal     |  | Tech Fee Split    |                             |
| | Gateway    |  | Gateway           |                             |
| +------------+  +-------------------+                             |
|                                                                   |
|  Supporting Services:                                             |
|  - Order Creation Service     - Payment Status Service            |
|  - MIGS Interface Service     - Authentication Service            |
|  - Tech Fee Transform Service - Order Logs Service                |
|  - Payment Callback Handler   - Payment Result Processor          |
+-------------------------------------------------------------------+
```

### Module Responsibilities

| Module | Role |
|---|---|
| `az_cms_rl_payment_restlet` | External API entry point (POST: create order, GET: check status / get tech fee message) |
| `az_cms_lib_payment_gateway_module` | Central orchestrator; routes all requests through factory and services |
| `az_cms_lib_payment_gateway_factory` | Instantiates the correct gateway class (Normal or TechFeeSplit) |
| `az_cms_lib_configuration_service` | Loads and exposes building configuration and gateway setup from NetSuite records |
| `az_cms_lib_authentication_service` | Provides Basic Auth credentials (Base64 encoded) for Network International API calls |
| `az_cms_lib_maintenance_service` | Checks if payments are blocked for a building; supports a test-customer bypass |
| `az_cms_lib_order_creation_service` | Calls the Network International "create order" endpoint |
| `az_cms_lib_payment_status_service` | Calls the Network International "order status" endpoint |
| `az_cms_lib_migs_interface_service` | Creates and updates the MIGS payment interface record in NetSuite |
| `az_cms_lib_techfee_transaction_transform_service` | Generates the tech fee invoice and customer payment in NetSuite after a successful payment |
| `az_cms_lib_payment_callback_handler` | Processes payment gateway callbacks end-to-end (load MIGS, check status, process result) |
| `az_cms_lib_payment_result_processor` | Updates MIGS record and triggers invoice/payment creation on success; logs failure details |
| `az_cms_lib_order_logs_service` | Retrieves, filters, and analyses order logs from the gateway API |
| `az_cms_sl_payment_redirect` | Suitelet that receives the post-payment redirect from the gateway and renders result pages |
| `az_cms_sl_order_logs` | Suitelet UI for reconciliation of gateway logs against NetSuite MIGS records |
| `az_cms_mr_order_logs_sync` | Map/Reduce script for daily bulk reconciliation and reprocessing |
| `az_cms_ue_migs_order_status_button` | User Event that adds manual action buttons on MIGS records |

---

## 3. Payment Channels

The system recognises four payment source channels. The channel label is stored on the MIGS record for traceability.

| Channel ID | Channel Name | Description |
|---|---|---|
| `FORM` | Customer Payment Form | Initiated via a NetSuite-hosted form |
| `RESTLET` | DCM Mobile APP | Initiated via the mobile application through the RESTlet API |
| `PORTAL` | Customer Portal | Initiated via the Deyaar self-service customer portal |
| `PAYMENT_LINK` | Payment Link | Initiated via a shared payment link |

---

## 4. Invoice Types

The system supports three invoice types. Each type has a distinct accounting configuration (class, subsidiary, AR account, activity, custom form) and separate merchant outlet IDs and API keys configured per building.

| Invoice Type ID | Name | Subsidiary | Class | Activity ID |
|---|---|---|---|---|
| `1` | Association | 98 | 6 | 73 |
| `2` | Utility | 97 | 7 | 74 |
| `3` | Fitout | 97 | 7 | 74 |

**Bank Account Routing:**
- Invoice Type 1 (Association) uses the Association Bank account
- Invoice Types 2 and 3 (Utility / Fitout) use the Utility & Fitout Bank account

---

## 5. Gateway Types

The payment gateway supports two processing modes, determined automatically from the building's **Gateway Setup ID** and **Tech Fee Percentage** configuration.

### 5.1 Normal Payment (Gateway Setup ID = 1)

- A single payment order is created for the full invoice amount.
- A single outlet (Standard Outlet) is used.
- No tech fee invoice or payment is generated in NetSuite.

### 5.2 Tech Fee Split Payment (Gateway Setup ID = 2 or higher)

- A **split payment order** is created, splitting the total charge between:
  - **Main Outlet** — receives the base invoice amount.
  - **Tech Fee Outlet** — receives the tech fee amount.
- The total charged to the customer = Base Amount + Tech Fee Amount.
- After a successful payment, the system automatically generates:
  1. A **Tech Fee Invoice** in NetSuite.
  2. A **Customer Payment** applied against the Tech Fee Invoice.

#### Tech Fee Calculation

```
Tech Fee Amount  = Base Amount x (Tech Fee Percentage / 100)  [rounded to 2 decimal places]
Total Charged    = Base Amount + Tech Fee Amount
```

**Tech Fee Percentages** are configured separately per invoice type on the Building record:
- Association Tech Fee % -> `custrecord_az_dcm_assciation_techfee`
- Utility Tech Fee %     -> `custrecord_az_dcm_utility_techfee`
- Fitout Tech Fee %      -> `custrecord_az_dcm_fitout_techfee`

---

## 6. End-to-End Payment Flow

### Phase 1 — Payment Initiation

```
Customer / App
  |
  |  POST /restlet?{script}&{deploy}
  |  Body: { buildingId, invoiceTypeId, customerId, invoices: [{id, amount}] }
  |
  v
RESTlet (az_cms_rl_payment_restlet)
  |
  +-- Validate request body fields
  +-- Check Maintenance Mode
  |     +-- If blocked (non-test customer) -> return Maintenance URL
  |     +-- If allowed -> continue
  +-- Load customer info
  +-- Determine Gateway Type (Normal or Tech Fee Split)
  +-- Call Order Creation Service
  |     +-- Load building config (outlets, API keys, tech fee %)
  |     +-- Calculate amounts
  |     +-- Format request body for Network International API
  |     +-- POST to Network International Create Order endpoint
  |     +-- Parse response (orderRef, checkoutUrl, State)
  +-- Create MIGS Interface Record (status = STARTED)
  +-- Attach messageConfig (banner/notification if configured)
  |
  +-- Return to caller:
        { success: true, PaymentLink: checkoutUrl, State: "STARTED",
          OrderReference, TransactionId, gatewayType, amounts }
```

### Phase 2 — Customer Checkout

The customer is redirected to the Network International hosted checkout page (the `PaymentLink` URL). The customer completes payment using their credit/debit card.

### Phase 3 — Payment Callback

After the customer completes (or abandons) payment, Network International redirects to the **Redirect URL** configured in the Gateway Setup record. This hits the **Payment Redirect Suitelet**.

```
Network International -> GET /suitelet?{script}&{deploy}&ref={orderRef}
  |
  v
Suitelet (az_cms_sl_payment_redirect)
  |
  +-- Check if maintenance redirect (parameters.maintenance === 'true')
  |     +-- Display maintenance page and exit
  |
  +-- Extract orderRef from URL parameter (ref)
  |
  +-- Delegate to Payment Callback Handler
        |
        +-- Step 1: Load MIGS record by orderRef
        |     +-- Retrieve: buildingId, invoices, customerId, invoiceTypeId, gatewayType
        |
        +-- Step 2: Call Payment Status Service (GET order status from Network International)
        |     +-- Returns: State, ResultCode, card details, amounts, etc.
        |
        +-- Step 3a -- If payment SUCCESSFUL (State = "PURCHASED"):
        |     +-- Update MIGS record (status, card details, PG Code, checkbox = true)
        |     +-- If Tech Fee Split and techFeeAmount > 0:
        |     |     +-- Check for duplicate tech fee invoice (by MIGS ID reference)
        |     |     +-- Create Tech Fee Invoice (if not already exists)
        |     |     +-- Create Customer Payment (applied to Tech Fee Invoice)
        |     |     +-- Update MIGS: techFeeStatus, techFeeInvoiceId, techFeePaymentId
        |     +-- Render SUCCESS page
        |
        +-- Step 3b -- If payment FAILED / CANCELLED / other:
              +-- Update MIGS record with failure status and details
              +-- Render FAILED page
```

### Phase 4 — Result Pages Rendered to Customer

| Result | Page Displayed |
|---|---|
| Payment successful | Success confirmation page with order reference, transaction ID, and card summary |
| Payment failed | Failure page with status and guidance to contact support |
| System error | Error page with support contact message |
| Maintenance mode | Maintenance notification page |

---

## 7. Tech Fee Functionality

### 7.1 How It Works

When a building is configured with Tech Fee Split mode, every payment order includes an additional technology fee charged to the customer. The fee is collected by a dedicated **Tech Fee Outlet** on the Network International gateway.

After a successful payment callback, NetSuite automatically generates:

| Record Created | Details |
|---|---|
| **Tech Fee Invoice** | Customer invoice for the tech fee amount. Uses a dedicated custom form per invoice type. Memo: "Tech Fee Inclusive of VAT (Auto Generated)". |
| **Customer Payment** | Customer payment record applied to the tech fee invoice. Payment method = Credit Card (internal ID: 7). Memo: "Tech Fee". |

### 7.2 Duplicate Prevention

Both the Tech Fee Invoice and Customer Payment include a reference to the originating MIGS record (`custbody_az_cms_migsid`). Before creating these records, the system searches for existing ones with the same MIGS reference to prevent duplication on retries.

### 7.3 Tech Fee Status Values (on MIGS Record)

| Status Code | Meaning |
|---|---|
| `1` — Success | Both invoice and customer payment created successfully |
| `2` — Failed | Either invoice or payment creation failed (error message stored separately) |
| `3` — Not Applied | Tech fee amount was 0; no records were created |

### 7.4 Tech Fee Message Display

The gateway can display a configurable **banner or badge** to customers before payment, informing them of the applicable tech fee percentage. This message is configured on the Gateway Setup record and can include a `{{TECH_FEE}}` placeholder that is dynamically replaced at runtime with the actual percentage.

The message is available via:
- **RESTlet GET** with `action=getTechFeeMessage` — returns JSON with title, body, and tech fee details
- **Portal Form** — rendered as inline HTML badge

If no tech fee applies (Normal gateway type), the `{{TECH_FEE}}` placeholder is replaced with an empty string.

---

## 8. Maintenance Mode

### 8.1 Two-Level Maintenance Mode

Maintenance mode can be activated at two levels. **Building level takes priority** over Gateway Setup level.

| Level | Where Configured | Custom Record Field |
|---|---|---|
| Building Level (Priority) | Building record (`customrecord_az_cms_building`) | `custrecord_az_cms_maintanance_mode` |
| Gateway Setup Level | Gateway Setup record (`customrecord_az_cms_building_pgsetup`) | `custrecord_az_cms_pgsetup_maintenance` |

### 8.2 Behaviour When Active

When maintenance mode is active for a building:
1. Payment initiation is **blocked** for all customers.
2. The system returns a **Maintenance URL** pointing to the payment redirect Suitelet with `maintenance=true`.
3. The customer sees a maintenance notification page with a configured message.

### 8.3 Test Customer Bypass

A single **Test Customer** (identified by a fixed internal ID configured in system constants) is excluded from maintenance mode and can always initiate payments. This enables end-to-end testing without disabling maintenance for all users.

> **Action Required:** The test customer internal ID is currently hardcoded (`30161`) and must be replaced with the actual production customer internal ID before go-live.

### 8.4 Fail-Open Policy

If the maintenance mode check fails due to a technical error, the system **allows payment to proceed** (fail-open). This is a deliberate design decision to ensure that a configuration error does not inadvertently block all customers from paying.

---

## 9. NetSuite Custom Records & Configuration

### 9.1 Building Record (`customrecord_az_cms_building`)

The Building record is the primary configuration record. Fields relevant to the Payment Gateway:

| Field Group | Fields |
|---|---|
| Gateway Setup | Reference to Gateway Setup record (`custrecord_az_cms_building_pgsetup`) |
| Standard Outlet IDs | Association (`custrecord_az_cms_building_oamid`), Utility (`custrecord_az_cms_building_utilitymid`), Fitout (`custrecord_az_cms_building_fitoutmid`) |
| Standard API Keys | Association (`custrecord_az_cms_building_oashs1`), Utility (`custrecord_az_cms_building_utshs1`), Fitout (`custrecord_az_cms_building_foshs1`) |
| Main Outlet IDs | Association (`custrecord_az_cms_associat_servi_outleti`), Utility (`custrecord_az_cms_utility_servi_outleti`), Fitout (`custrecord_az_cms_fitout_servi_outleti`) |
| Tech Fee Outlet IDs | Association (`custrecord_az_cms_associat_servit_outlet`), Utility (`custrecord_az_cms_utility_servit_outlet`), Fitout (`custrecord_az_cms_fitout_servit_outlet`) |
| Full API Keys | Association (`custrecord_az_cms_associat_apikey`), Utility (`custrecord_az_cms_utility_apikey`), Fitout (`custrecord_az_cms_fitout_apikey`) |
| Master Outlet IDs | Association (`custrecord_az_cms_association_mas_outlet`), Utility (`custrecord_az_cms_utility_mas_outlet`), Fitout (`custrecord_az_cms_fitout_mas_outlet`) |
| Tech Fee Percentages | Association (`custrecord_az_dcm_assciation_techfee`), Utility (`custrecord_az_dcm_utility_techfee`), Fitout (`custrecord_az_dcm_fitout_techfee`) |
| Bank Accounts | AR Account Tech Fee (`custrecord_az_cms_ar_account_tech_fee`), Utility/Fitout Bank (`custrecord_az_cms_util_fitou_acc_techfee`), Association Bank (`custrecord_az_cms_associat_acc_techfee`), GL Item Tech Fee (`custrecord_az_cms_gl_item_techfee`) |
| Building-Level Maintenance | Mode enabled (`custrecord_az_cms_maintanance_mode`), Message (`custrecord_az_cms_maintanance_message`) |

### 9.2 Gateway Setup Record (`customrecord_az_cms_building_pgsetup`)

One Gateway Setup record can be shared across multiple buildings. Key fields:

| Field | Field ID | Description |
|---|---|---|
| Environment | `custrecord_az_cms_pgsetup_environment` | Production (value=1) or Sandbox |
| Production URL | `custrecord_az_cms_pgsetup_produrl` | Base URL for production API calls |
| Sandbox URL | `custrecord_az_cms_pgsetup_sandboxurl` | Base URL for sandbox API calls |
| Create Order Endpoint | `custrecord_az_cms_pgsetup_createorder` | Path, e.g. `/create-order?` |
| Order Status Endpoint | `custrecord_az_cms_pgsetup_orderstatus` | Path, e.g. `/order-status?` |
| Order Logs Endpoint | `custrecord_az_cms_pgsetup_orderlogs` | Path, e.g. `/retrieve-logs?` |
| Production Redirect URL | `custrecord_az_cms_pgsetup_prodredirect` | Post-payment redirect (production) |
| Sandbox Redirect URL | `custrecord_az_cms_pgsetup_sandboxredirec` | Post-payment redirect (sandbox) |
| Skip Confirmation Page | `custrecord_az_cms_pgsetup_skipconfirm` | Boolean — skips confirmation step on gateway |
| Enable Logging | `custrecord_az_cms_pgsetup_enablelogging` | Boolean — enables detailed logging |
| Message Title | `custrecord_az_cms_pgsetup_msg_title` | Informational banner title |
| Message Body | `custrecord_az_cms_pgsetup_msg_body` | Banner body (supports `{{TECH_FEE}}` placeholder) |
| Show Message | `custrecord_az_cms_pgsetup_msg_show` | Boolean — controls banner visibility |
| Maintenance Mode | `custrecord_az_cms_pgsetup_maintenance` | Global maintenance flag |
| Maintenance Message | `custrecord_az_cms_pgsetup_maintenan_msg` | Message for maintenance page |
| Maintenance URL | `custrecord_az_cms_pgsetup_maintananc_url` | Custom URL for maintenance redirect |

**Gateway Setup ID Logic:**
- ID `1` = Normal Payment Gateway
- ID `2` = Tech Fee Split Payment Gateway
- ID `3+` = Defaults to Tech Fee Split

### 9.3 Payment Gateway Configuration Record (`customrecord_az_cms_paym_gate_config`)

Stores the API credentials used to authenticate with Network International. This is a singleton record (internal ID = `1`).

| Field | Field ID | Description |
|---|---|---|
| Azure Username | `custrecord_az_cms_azure_user_name` | API username |
| Azure Password | `custrecord_az_cms_azure_password` | API password |

Credentials are Base64-encoded and sent as `Authorization: Basic {encoded}` in all API calls.

### 9.4 MIGS Interface Record (`customrecordaz_cms_migspaymentinterface`)

See Section 11 for the full field reference.

### 9.5 Network PG Codes Record (`customrecord_az_cms_network_pg_codes`)

A lookup table mapping Network International result codes (e.g. `00`, `01`) to human-readable descriptions. The description is stored on the MIGS record after payment processing.

| Field | Field ID |
|---|---|
| Code | `custrecord_az_cms_network_pg_code` |
| Description | `custrecord_az_cms_network_pg_description` |

### 9.6 Invoice Type Record (`customrecord_az_cms_invoicetype`)

Contains the AR Account (`custrecord1631`) used when creating tech fee invoices, looked up by activity type ID.

---

## 10. Scripts & Deployments Inventory

### 10.1 RESTlet

| Item | Value |
|---|---|
| Script Type | RESTlet |
| File | `channels/az_cms_rl_payment_restlet.js` |
| Purpose | External API for mobile app and portal integrations |

**Endpoints:**

| Method | Parameters | Action |
|---|---|---|
| `POST` | Request body with buildingId, invoiceTypeId, customerId, invoices | Create payment order |
| `GET` | `orderRef`, `buildingId`, `invoiceType` | Check payment status |
| `GET` | `action=getTechFeeMessage`, `buildingId`, `invoiceType`, `baseAmount` (optional) | Get tech fee message |

### 10.2 Suitelets

| Script | Deployment | Purpose |
|---|---|---|
| `az_cms_sl_payment_redirect` | `customdeploy_az_cms_sl_payment_redirect` | Payment callback redirect — renders success/failure/error pages |
| `az_cms_sl_payment_redirect` | `customdeploy_az_cms_sl_mainten_redirect` | Maintenance page redirect |
| `az_cms_sl_order_logs` | Configured in account | Order logs viewer and reconciliation UI |

### 10.3 Map/Reduce Script

| Item | Value |
|---|---|
| File | `mapreduces/az_cms_mr_order_logs_sync.js` |
| Schedule | Daily (recommended) |
| Purpose | Bulk reconciliation of gateway orders against NetSuite MIGS records |

**Script Parameters:**

| Parameter ID | Description | Default |
|---|---|---|
| `custscript_az_cms_gateway_setup_id` | Gateway Setup ID to process | `2` |
| `custscript_az_cms_days_back` | Number of days to look back for orders | `0` (today only) |
| `custscript_az_cms_email_filter` | Filter logs by customer email address | (empty) |
| `custscript_az_cms_order_ref` | Process a single specific order reference | (empty) |

### 10.4 User Event Script

| Item | Value |
|---|---|
| File | `userevents/az_cms_ue_migs_order_status_button.js` |
| Applied To | MIGS Interface Record (`customrecordaz_cms_migspaymentinterface`) |
| Events | `beforeLoad`, `afterSubmit` |

**Buttons Added (conditionally on the MIGS record):**

| Button Label | Display Condition | Action Triggered |
|---|---|---|
| **Order Status** | Transaction No set, Building set, Status is not PURCHASED, no Customer Payment linked | Runs full `handleCallback` pipeline — re-checks gateway and processes result |
| **Generate Tech Fee Transactions** | Tech Fee Amount > 0, Status = PURCHASED, Tech Fee Status is not Success | Creates tech fee invoice and customer payment directly |

---

## 11. MIGS Interface Record (Payment Ledger)

The MIGS Interface record (`customrecordaz_cms_migspaymentinterface`) is the central audit record created for every payment order. It persists and is updated across all payment lifecycle stages.

### 11.1 Record Lifecycle

| Stage | When Updated | Key Fields Set |
|---|---|---|
| Order Created | Immediately after gateway returns `orderRef` | Transaction No, Invoices, Building, Amounts, Status = STARTED |
| Payment Successful | After gateway callback (PURCHASED) | Status = PURCHASED, Card Details, PG Code, Checkbox = true |
| Payment Failed | After gateway callback (non-PURCHASED) | Status = FAILED/other, Logs |
| Tech Fee Created | After tech fee invoice and payment generated | Tech Fee Invoice ID, Tech Fee Payment ID, Tech Fee Status = Success (1) |
| Tech Fee Failed | If tech fee creation fails | Tech Fee Status = Failed (2), Tech Fee Error message |
| Tech Fee Not Applicable | Tech fee amount = 0 | Tech Fee Status = Not Applied (3) |

### 11.2 Key Field Reference

| Field | Field ID | Description |
|---|---|---|
| Transaction No (Order Ref) | `custrecord_az_cms_migspayment_transno` | Network International order reference |
| Status | `custrecord_az_cms_migspayment_message` | Payment status (STARTED / PURCHASED / FAILED / etc.) |
| Comment | `custrecord_az_cms_migspayment_comment` | Always "Network Payment Gateway" |
| Invoices | `custrecord_az_cms_migspayments_invoices` | Multi-select list of invoice internal IDs |
| Payment Details | `custrecord_az_cms_migspayment_paydetails` | Encoded invoice ID + amount pairs |
| Building | `custrecord_az_cms_migspayment_building` | Building record reference |
| Base Amount | `custrecord_az_cms_migspayment_amt` | Invoice total (excluding tech fee) |
| Bank Amount | `custrecord_az_migs_bankamount` | Total sent to gateway (including tech fee) |
| Tech Fee Amount | `custrecord_az_cms__migs_techfee_amt` | Tech fee portion of total |
| Tech Fee Bank Amount | `custrecord_az_cms_migs_techfee_bankamoun` | Total bank amount |
| CP Total | `custrecord_az_migs_cptotal` | CP Total amount |
| Payment From | `custrecord_az_cms_migspayment_paymentfro` | Source channel |
| Customer | `custrecord_az_cms_migs_customer` | Customer internal ID |
| Invoice Type | `custrecord_az_cms_migs_invoice_type` | Invoice type ID (1/2/3) |
| Payment Checkbox | `custrecord_az_cms_migspayment_checkbox` | `true` when payment is PURCHASED |
| Card Type | `custrecord_az_cms_migspayments_cardtype` | DEBIT / CREDIT |
| Card Name | `custrecord_az_cms_migs_card_type2` | VISA / MASTERCARD / etc. |
| Cardholder Name | `custrecord_az_cms_migs_card_holder` | Cardholder full name |
| Card PAN | `custrecord_az_cms_migs_pan_number` | Masked card number |
| Card Expiry Date | `custrecord_az_cms_migs_expiry_date` | Card expiry date |
| Merchant ID | `custrecord_az_cms_migspayments_merchid` | Merchant ID used in the transaction |
| PG Code | `custrecord_az_cms_migs_pg_code` | Reference to Network PG Code record |
| PG Code Description | `custrecord_az_cms_migs_pg_description` | Result code description text |
| Tech Fee Invoice | `custrecord_az_cms__migs_techfee_invoice` | Tech Fee Invoice internal ID |
| Tech Fee Payment | `custrecord_az_cms__migs_techfee_receipt` | Tech Fee Customer Payment internal ID |
| Tech Fee Status | `custrecord_az_cms_migs_tech_fee_status` | 1=Success / 2=Failed / 3=Not Applied |
| Tech Fee Error | `custrecord_az_cms_migs_techfee_error` | Error message when tech fee failed |
| Gateway Setup | `custrecord_az_cms_migspayment_pgsetup` | Reference to Gateway Setup record |
| Customer Payment | `custrecord_az_cms_migspayment_custpay` | Customer payment record reference |
| Logs | `custrecord_az_cms_migspayment_logs` | ResultMessage from order status API |
| Created At | `custrecord_az_cms_migspayments_createdat` | Date of MIGS record update |
| Check Number | `custrecord_az_cms_migspayment_receiptno` | Receipt number (default: `1111`) |
| Reprocess Payment | `custrecord_az_cms_migs_get_paymentstatus` | Checkbox — triggers order status recheck when set |
| Generate Tech Fee | `custrecord_az_cms_migs_regen_techfee` | Checkbox — triggers tech fee regeneration when set |

---

## 12. Order Logs & Reconciliation

### 12.1 Order Logs Suitelet (`az_cms_sl_order_logs`)

An internal NetSuite UI tool accessible to administrators and functional consultants. It:
1. Accepts filter inputs: Gateway Setup, Start Date, End Date, and optional Email.
2. Calls the Network International **retrieve-logs** endpoint to fetch gateway orders.
3. Performs a batch lookup of MIGS records by order reference codes.
4. Reconciles each gateway order against its MIGS record and displays the result.

### 12.2 Reconciliation Status

| Reconciliation Result | Meaning | Row Colour in UI |
|---|---|---|
| **MATCH** | Gateway status and MIGS status are identical | Green |
| **MISMATCH** | Gateway status differs from MIGS status | Red |
| **MISSING** | Order exists in gateway but no corresponding MIGS record found in NetSuite | Orange |

### 12.3 Statistics Displayed

| Metric | Description |
|---|---|
| Total Orders | All orders returned by the gateway for the date range |
| Purchased | Orders with gateway status = PURCHASED |
| Failed | Orders with gateway status = FAILED |
| Started | Orders with gateway status = STARTED (pending) |
| Matched | Orders where gateway and MIGS statuses agree |
| Mismatched | Orders where gateway and MIGS statuses differ |
| Missing in NS | Orders with no corresponding MIGS record |
| Split Payments | Orders that involved a tech fee split |

### 12.4 Map/Reduce Daily Sync

The Map/Reduce script runs daily to automatically process any stuck or unprocessed payments:

1. Fetches all valid orders from the gateway for the configured date range.
2. For each order, checks whether a MIGS record exists (skips orders with no MIGS — may be external).
3. Runs `handleCallback(orderRef)` — the full payment callback pipeline, including duplicate-safe tech fee creation.
4. Compiles a summary and sends an email report.

The script is fully **idempotent** — duplicate protection on tech fee invoice/payment creation prevents double-processing of already-handled orders.

---

## 13. Manual Reprocessing & Recovery

### 13.1 From the MIGS Record (User Event Buttons)

Navigate to the MIGS Interface record in NetSuite. Two action buttons appear conditionally on the record form.

**"Order Status" Button**
- When visible: Transaction No is set, Building is set, Status is not PURCHASED, and no Customer Payment is linked.
- Action: Runs the full `handleCallback` pipeline — re-checks the current gateway status, updates the MIGS record, and if the payment is now PURCHASED, creates tech fee records.

**"Generate Tech Fee Transactions" Button**
- When visible: Tech Fee Amount > 0, Status = PURCHASED, Tech Fee Status is not Success.
- Action: Directly creates the tech fee invoice and customer payment using data already stored on the MIGS record. Built-in duplicate protection ensures existing records are reused rather than recreated.

### 13.2 From the Map/Reduce Script (Single Order)

The Map/Reduce script can be triggered manually via the NetSuite script deployment with the parameter `custscript_az_cms_order_ref` set to a specific order reference. This processes a single order through the full pipeline without affecting others.

---

## 14. Error Handling & Fail-Safe Behaviour

| Scenario | System Behaviour |
|---|---|
| Maintenance mode config lookup fails | Fail-open: payment is allowed to proceed |
| Network International API returns non-200 on create order | Error thrown; MIGS record is NOT created |
| Tech fee invoice creation fails | MIGS status set to `Failed`; error message stored; processing continues without blocking main payment |
| Tech fee payment creation fails | MIGS status set to `Failed`; error message stored; invoice remains but unpaid |
| MIGS record not found on callback | Error page rendered to customer with support reference |
| Payment callback processing fails | Error page rendered; MIGS record is not updated |
| Map/Reduce reduce-phase error per individual order | Error logged for that order; processing continues for remaining orders; captured in summary email |
| Duplicate tech fee invoice/payment detected | Existing records are reused; no new records created |

---

## 15. API Contracts

### 15.1 Create Payment Order (RESTlet POST)

**Request Body:**
```json
{
  "buildingId": 123,
  "invoiceTypeId": 1,
  "customerId": 456,
  "invoices": [
    { "id": 789, "amount": 5000.00 }
  ]
}
```

**Success Response:**
```json
{
  "success": true,
  "PaymentLink": "https://gateway.network.ae/checkout/...",
  "State": "STARTED",
  "OrderReference": "ORD-20240101-XXXXX",
  "TransactionId": 1234,
  "gatewayType": "tech_fee_split",
  "amounts": {
    "base": 5000.00,
    "techFee": 150.00,
    "total": 5150.00
  },
  "message": {
    "title": "Payment Information",
    "body": "A technology fee of 3% applies"
  }
}
```

**Maintenance Mode Response:**
```json
{
  "success": true,
  "PaymentLink": "https://.../suitelet?maintenance=true&buildingId=123",
  "State": "MAINTENANCE",
  "maintenanceMode": true,
  "message": "System under maintenance. Please try again later."
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Building ID is required"
}
```

---

### 15.2 Check Payment Status (RESTlet GET)

**Request Parameters:**
```
?orderRef=ORD-20240101-XXXXX&buildingId=123&invoiceType=1
```

**Response:**
```json
{
  "success": true,
  "isPaymentSuccessful": true,
  "paymentDetails": {
    "status": "PURCHASED",
    "resultCode": "00",
    "resultMessage": "Approved",
    "amount": 5150.00,
    "currency": "AED",
    "orderRef": "ORD-20240101-XXXXX",
    "cardType": "CREDIT",
    "cardName": "VISA",
    "cardholderName": "John Doe",
    "cardPan": "4111XXXXXXXX1111",
    "merchantId": "M123456"
  }
}
```

---

### 15.3 Get Tech Fee Message (RESTlet GET)

**Request Parameters:**
```
?action=getTechFeeMessage&buildingId=123&invoiceType=1&baseAmount=5000
```

**Response:**
```json
{
  "success": true,
  "message": {
    "title": "Payment Notice",
    "body": "A technology fee of 3% will be applied to your payment",
    "show": true,
    "techFee": {
      "percentage": 3,
      "hasCharge": true,
      "calculation": {
        "baseAmount": 5000.00,
        "techFeeAmount": 150.00,
        "totalAmount": 5150.00,
        "formattedBase": "AED 5,000.00",
        "formattedTechFee": "AED 150.00",
        "formattedTotal": "AED 5,150.00"
      }
    }
  }
}
```

---

### 15.4 Network International API Authentication

All calls to the Network International API use:

| Header | Value |
|---|---|
| `Content-Type` | `application/json` |
| `Cache-Control` | `no-cache` |
| `Authorization` | `Basic {Base64(username:password)}` |

Timeout: 60 seconds. Retry policy: 3 attempts with 2-second delay between retries.

### 15.5 Create Order URL Format

```
{baseUrl}{createOrderEndpoint}outletId={outletId}&authorizationKey={apiKey}
```

### 15.6 Order Status URL Format

```
{baseUrl}{orderStatusEndpoint}outletId={outletId}&orderRef={orderRef}&transactionId={migsId}&authorizationKey={apiKey}
```

---

## 16. Validation Rules & Business Rules

| Rule | Detail |
|---|---|
| Building ID required | Every payment initiation and status check must include a valid Building ID |
| Invoice Type required | Must be `1` (Association), `2` (Utility), or `3` (Fitout) |
| Customer ID required | Must be a valid NetSuite customer internal ID |
| Invoices required | At least one invoice with a positive amount must be provided |
| Amount range | Minimum: `0` AED, Maximum: `500,000` AED |
| Tech Fee Percentage range | `0%` to `100%` |
| Currency | Always AED |
| Payment method for tech fee payments | Credit Card (NetSuite internal ID: `7`) |
| Order quantity on tech fee invoice | Always `1` |
| Default check number | `1111` |
| Payment status for success | Gateway response `State = "PURCHASED"` |
| Invoice payment details format | `{invoiceId}-{amount}H{invoiceId}-{amount}H...` (H = delimiter) |
| Tech fee invoice memo | "Tech Fee Inclusive of VAT (Auto Generated)" |
| Tech fee payment memo | "Tech Fee" |
| Gateway API comment on MIGS | "Network Payment Gateway" |
| Approval status on tech fee invoices | Approved (internal ID: `2`) |

---

## 17. Assumptions & Open Items

| # | Item | Status | Owner |
|---|---|---|---|
| 1 | Test Customer Internal ID (`30161`) must be replaced with the actual production internal ID before go-live | **OPEN — Action Required** | Technical Team |
| 2 | Tech Fee Status list values (`1`, `2`, `3`) must be confirmed as the actual NetSuite internal IDs for the list field options | **OPEN — Action Required** | Technical Team |
| 3 | Summary email recipient (employee internal ID `57826`) must be updated to the correct production user(s) | **OPEN — Action Required** | Technical Team |
| 4 | Gateway Setup ID `1` (Normal) and ID `2` (Tech Fee Split) must match the actual records deployed in the target NetSuite account | **To Confirm** | Functional Consultant |
| 5 | Custom form IDs used in tech fee invoices (ID `139` for Association, ID `150` for Utility/Fitout) must be validated in the target environment | **To Confirm** | Functional Consultant |
| 6 | The MIGS record custom record type internal ID (`956`) referenced in the Order Logs Suitelet URL must be verified in the target account | **To Confirm** | Functional Consultant |
| 7 | The custom maintenance URL feature (code is present but commented out in the payment gateway module) is not yet active in production | **Noted** | Business Team |
| 8 | The `custbody_az_cms_invoicetype` field on the Invoice record is used for tech fee invoice deduplication; the stored value must match the activity ID (73 for Association, 74 for Utility/Fitout) | **To Confirm** | Functional Consultant |

---

## 18. Glossary

| Term | Definition |
|---|---|
| **MIGS** | Merchant Interface for Gateway System — the internal NetSuite custom record used as the payment audit ledger |
| **OrderRef** | Unique order reference string returned by Network International when a payment order is created |
| **RESTlet** | A NetSuite server-side script that exposes a REST API endpoint for external systems |
| **Suitelet** | A NetSuite server-side script that generates web pages (used for redirect handling and admin UIs) |
| **User Event Script** | A NetSuite script that fires before/after record operations (load, save) |
| **Map/Reduce Script** | A NetSuite script type designed for large-scale parallel data processing |
| **Tech Fee** | A technology service fee charged to the customer as a percentage of the invoice base amount |
| **Tech Fee Split** | A gateway mode where a payment is routed across two outlets: one for the base invoice amount and one for the tech fee |
| **Outlet ID** | A merchant outlet identifier assigned by Network International, used to route payment proceeds |
| **PG Code** | Payment Gateway result code from Network International (e.g. `00` = Approved, `01` = Declined) |
| **Fail-Open** | A design decision where, if a safety check fails technically, the system allows the action to proceed rather than blocking it |
| **Gateway Setup Record** | A NetSuite custom record holding all connection parameters for the Network International payment gateway |
| **Maintenance Mode** | A configurable flag that blocks all payment initiations for a building, redirecting customers to a maintenance page |
| **Idempotent** | An operation that produces the same result regardless of how many times it is executed; duplicate protection ensures re-running a payment does not create duplicate records |

---

## 19. Sign-Off

This document has been reviewed and approved by the undersigned. By signing, each party confirms that the described functionality accurately represents the agreed scope and behaviour of the Deyaar CMS Payment Gateway integration, and that all open items listed in Section 17 have been discussed and assigned.

---

### Functional Consultant Sign-Off

| Field | Value |
|---|---|
| Name | _________________________________ |
| Role | Functional Consultant |
| Date | _________________________________ |
| Signature | _________________________________ |
| Comments | _________________________________ |

---

### Business Team Representative Sign-Off

| Field | Value |
|---|---|
| Name | _________________________________ |
| Role | _________________________________ |
| Date | _________________________________ |
| Signature | _________________________________ |
| Comments | _________________________________ |

---

### Technical Lead Sign-Off

| Field | Value |
|---|---|
| Name | _________________________________ |
| Role | Technical Lead |
| Date | _________________________________ |
| Signature | _________________________________ |
| Comments | _________________________________ |

---

### Project Manager / Contract Authority Sign-Off

| Field | Value |
|---|---|
| Name | _________________________________ |
| Role | Project Manager |
| Date | _________________________________ |
| Signature | _________________________________ |
| Comments | _________________________________ |

---

*End of Document*

---

**Document Control**

| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0 | 2026-03-08 | Technical Team | Initial release — full system documentation |
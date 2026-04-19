# Payment Gateway — Functional Reference Document

**Project:** Deyaar CMS — NetSuite Payment Gateway Integration
**Document Version:** 1.1
**Date:** 2026-03-08
**Status:** For Review & Sign-Off
**Change Summary (v1.1):** Added Section 19 — Payment Channel Integration Details (four channels, current vs target architecture, Normal Gateway fallback procedure). Updated Section 3, Section 5.1, and Section 17 with channel migration status and new open items.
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
19. [Payment Channel Integration Details](#19-payment-channel-integration-details)
20. [Sign-Off](#20-sign-off)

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

| Channel ID | Channel Name | Entry Script | New PaymentGateway Module | Status |
|---|---|---|---|---|
| `FORM` | Customer Payment Form | `az_cms_sl_customer_payment_forms.js` | ✅ Integrated | Live on new module |
| `RESTLET` | DCM Mobile APP | `channels/az_cms_rl_payment_restlet.js` | ✅ Integrated | Live on new module |
| `PORTAL` | Customer Portal | `az_cms_sl_paymentgateway.js` | ⏳ Pending migration | Currently uses legacy `az_cms_tech_fee.js` |
| `PAYMENT_LINK` | Payment Link | `az_cms_sl_paymentlink.js` | ⏳ Pending migration | Currently uses legacy `az_cms_tech_fee.js` |

> See **Section 19** for a detailed breakdown of each channel's current implementation, integration approach, and migration notes.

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

> **Important:** The Normal Gateway is an **enhancement and formalisation of the existing (legacy) payment setup**, implemented as a managed fallback mode. If any issue arises with Tech Fee Split processing — such as a configuration error, outlet connectivity problem, or split order rejection by the gateway — the building can be switched to Normal mode to keep payments flowing without interruption.

- A single payment order is created for the full invoice amount.
- A single outlet (Standard Outlet) is used.
- No tech fee invoice or payment is generated in NetSuite.
- Functionally equivalent to the legacy `az_cms_tech_fee.js` single-outlet flow, but executed through the new modular, configuration-driven architecture.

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
| Gateway Setup | Reference to Gateway Setup record (`custrecord_az_cms_building_pgsetup` — "Payment Gateway Setup") |
| Standard Outlet IDs | Association (`custrecord_az_cms_building_oamid` — "Association MID"), Utility (`custrecord_az_cms_building_utilitymid` — "Utility MID"), Fitout (`custrecord_az_cms_building_fitoutmid` — "Fitout MID") |
| Standard API Keys | Association (`custrecord_az_cms_building_oashs1` — "Association SHS1"), Utility (`custrecord_az_cms_building_utshs1` — "Utility SHS1"), Fitout (`custrecord_az_cms_building_foshs1` — "Fitout SHS1") |
| Main Outlet IDs | Association (`custrecord_az_cms_associat_servi_outleti` — "Association Service Outlet ID [MAIN]"), Utility (`custrecord_az_cms_utility_servi_outleti` — "Utility Service Outlet ID [MAIN]"), Fitout (`custrecord_az_cms_fitout_servi_outleti` — "Fitout Service Outlet ID [MAIN]") |
| Tech Fee Outlet IDs | Association (`custrecord_az_cms_associat_servit_outlet` — "Association Service Outlet ID [TECH]"), Utility (`custrecord_az_cms_utility_servit_outlet` — "Utility Service Outlet ID [TECH]"), Fitout (`custrecord_az_cms_fitout_servit_outlet` — "Fitout Service Outlet ID [TECH]") |
| Full API Keys | Association (`custrecord_az_cms_associat_apikey` — "Association API Key"), Utility (`custrecord_az_cms_utility_apikey` — "Utility API Key"), Fitout (`custrecord_az_cms_fitout_apikey` — "Fitout API Key") |
| Master Outlet IDs | Association (`custrecord_az_cms_association_mas_outlet` — "Association Master Outlet ID"), Utility (`custrecord_az_cms_utility_mas_outlet` — "Utility Master Outlet ID"), Fitout (`custrecord_az_cms_fitout_mas_outlet` — "Fitout Master Outlet ID") |
| Tech Fee Percentages | Association (`custrecord_az_dcm_assciation_techfee` — "Association Tech Fee"), Utility (`custrecord_az_dcm_utility_techfee` — "Utility Tech Fee"), Fitout (`custrecord_az_dcm_fitout_techfee` — "Fit-out Tech Fee") |
| Bank Accounts | AR Account Tech Fee (`custrecord_az_cms_ar_account_tech_fee` — "A/R Account (Tech fee)"), Utility/Fitout Bank (`custrecord_az_cms_util_fitou_acc_techfee` — "Utility Bank Account (Tech fee)"), Association Bank (`custrecord_az_cms_associat_acc_techfee` — "Association Bank Account (Tech fee)"), GL Item Tech Fee (`custrecord_az_cms_gl_item_techfee` — "Tech Fee GL Item") |
| Building-Level Maintenance | Mode enabled (`custrecord_az_cms_maintanance_mode` — "Maintenance Mode"), Message (`custrecord_az_cms_maintanance_message` — "Maintenance Message") |

### 9.2 Gateway Setup Record (`customrecord_az_cms_building_pgsetup`)

One Gateway Setup record can be shared across multiple buildings. Key fields:

| Field | Field ID | Field Label | Description |
|---|---|---|---|
| Environment | `custrecord_az_cms_pgsetup_environment` | Environment | Production (value=1) or Sandbox |
| Production URL | `custrecord_az_cms_pgsetup_produrl` | Production Payments URL | Base URL for production API calls |
| Sandbox URL | `custrecord_az_cms_pgsetup_sandboxurl` | Staging Payments URL | Base URL for sandbox API calls |
| Create Order Endpoint | `custrecord_az_cms_pgsetup_createorder` | Create Order Endpoint | Path, e.g. `/create-order?` |
| Order Status Endpoint | `custrecord_az_cms_pgsetup_orderstatus` | Order Status Endpoint | Path, e.g. `/order-status?` |
| Order Logs Endpoint | `custrecord_az_cms_pgsetup_orderlogs` | Order Logs Endpoint | Path, e.g. `/retrieve-logs?` |
| Production Redirect URL | `custrecord_az_cms_pgsetup_prodredirect` | Production Redirect URL | Post-payment redirect (production) |
| Sandbox Redirect URL | `custrecord_az_cms_pgsetup_sandboxredirec` | Staging Redirect URL | Post-payment redirect (sandbox) |
| Skip Confirmation Page | `custrecord_az_cms_pgsetup_skipconfirm` | Skip Confirmation Page | Boolean — skips confirmation step on gateway |
| Enable Logging | `custrecord_az_cms_pgsetup_enablelogging` | Enable Debug Logging | Boolean — enables detailed logging |
| Message Title | `custrecord_az_cms_pgsetup_msg_title` | Message Title | Informational banner title |
| Message Body | `custrecord_az_cms_pgsetup_msg_body` | Message Body | Banner body (supports `{{TECH_FEE}}` placeholder) |
| Show Message | `custrecord_az_cms_pgsetup_msg_show` | Show Message | Boolean — controls banner visibility |
| Maintenance Mode | `custrecord_az_cms_pgsetup_maintenance` | Maintenance Mode | Global maintenance flag |
| Maintenance Message | `custrecord_az_cms_pgsetup_maintenan_msg` | Maintenance Message | Message for maintenance page |
| Maintenance URL | `custrecord_az_cms_pgsetup_maintananc_url` | Maintenance URL | Custom URL for maintenance redirect |

**Gateway Setup ID Logic:**
- ID `1` = Normal Payment Gateway
- ID `2` = Tech Fee Split Payment Gateway
- ID `3+` = Defaults to Tech Fee Split

### 9.3 Payment Gateway Configuration Record (`customrecord_az_cms_paym_gate_config`)

Stores the API credentials used to authenticate with Network International. This is a singleton record (internal ID = `1`).

| Field | Field ID | Field Label | Description |
|---|---|---|---|
| Azure Username | `custrecord_az_cms_azure_user_name` | Azure User Name | API username |
| Azure Password | `custrecord_az_cms_azure_password` | Azure Password | API password |

Credentials are Base64-encoded and sent as `Authorization: Basic {encoded}` in all API calls.

### 9.4 MIGS Interface Record (`customrecordaz_cms_migspaymentinterface`)

See Section 11 for the full field reference.

### 9.5 Network PG Codes Record (`customrecord_az_cms_network_pg_codes`)

A lookup table mapping Network International result codes (e.g. `00`, `01`) to human-readable descriptions. The description is stored on the MIGS record after payment processing.

| Field | Field ID | Field Label |
|---|---|---|
| Code | `custrecord_az_cms_network_pg_code` | Code |
| Description | `custrecord_az_cms_network_pg_description` | Error Description |

### 9.6 Invoice Type Record (`customrecord_az_cms_invoicetype`)

Contains the AR Account used when creating tech fee invoices, looked up by activity type ID.

| Field | Field ID | Field Label |
|---|---|---|
| AR Account | `custrecord1631` | A/R Account |
| Activity | `custrecord_az_cms_it_activity` | Activity |
| Class | `custrecord_az_cms_it_class` | Class |
| Online Payment | `custrecord_az_cms_it_onlinepayment` | Online Payment |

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

| Field | Field ID | Field Label | Description |
|---|---|---|---|
| Transaction No (Order Ref) | `custrecord_az_cms_migspayment_transno` | Transaction No. | Network International order reference |
| Status | `custrecord_az_cms_migspayment_message` | Message | Payment status (STARTED / PURCHASED / FAILED / etc.) |
| Comment | `custrecord_az_cms_migspayment_comment` | Comment | Always "Network Payment Gateway" |
| Invoices | `custrecord_az_cms_migspayments_invoices` | Invoices | Multi-select list of invoice internal IDs |
| Payment Details | `custrecord_az_cms_migspayment_paydetails` | Payment Details | Encoded invoice ID + amount pairs |
| Building | `custrecord_az_cms_migspayment_building` | Building | Building record reference |
| Base Amount | `custrecord_az_cms_migspayment_amt` | Amount | Invoice total (excluding tech fee) |
| Bank Amount | `custrecord_az_migs_bankamount` | Bank Amount | Total sent to gateway (including tech fee) |
| Tech Fee Amount | `custrecord_az_cms__migs_techfee_amt` | Tech Fee | Tech fee portion of total |
| Tech Fee Bank Amount | `custrecord_az_cms_migs_techfee_bankamoun` | Bank Amount (Payment + Tech Fee) | Total bank amount |
| CP Total | `custrecord_az_migs_cptotal` | Customer Payment Total | CP Total amount |
| Payment From | `custrecord_az_cms_migspayment_paymentfro` | Payment From | Source channel |
| Customer | `custrecord_az_cms_migs_customer` | Customer | Customer internal ID |
| Invoice Type | `custrecord_az_cms_migs_invoice_type` | Invoice Type | Invoice type ID (1/2/3) |
| Payment Checkbox | `custrecord_az_cms_migspayment_checkbox` | Create Customer Payment | `true` when payment is PURCHASED |
| Card Type | `custrecord_az_cms_migspayments_cardtype` | Card Type | DEBIT / CREDIT |
| Card Name | `custrecord_az_cms_migs_card_type2` | Card Type (Debit/Credit) | VISA / MASTERCARD / etc. |
| Cardholder Name | `custrecord_az_cms_migs_card_holder` | Card Holder | Cardholder full name |
| Card PAN | `custrecord_az_cms_migs_pan_number` | Pan Number | Masked card number |
| Card Expiry Date | `custrecord_az_cms_migs_expiry_date` | Expiry Date | Card expiry date |
| Merchant ID | `custrecord_az_cms_migspayments_merchid` | Merchant Id | Merchant ID used in the transaction |
| PG Code | `custrecord_az_cms_migs_pg_code` | Network Code | Reference to Network PG Code record |
| PG Code Description | `custrecord_az_cms_migs_pg_description` | Network Code Description | Result code description text |
| Tech Fee Invoice | `custrecord_az_cms__migs_techfee_invoice` | Tech Fee Invoice | Tech Fee Invoice internal ID |
| Tech Fee Payment | `custrecord_az_cms__migs_techfee_receipt` | Tech Fee Receipt | Tech Fee Customer Payment internal ID |
| Tech Fee Status | `custrecord_az_cms_migs_tech_fee_status` | Tech Fee Status | 1=Success / 2=Failed / 3=Not Applied |
| Tech Fee Error | `custrecord_az_cms_migs_techfee_error` | Tech Fee Log | Error message when tech fee failed |
| Gateway Setup | `custrecord_az_cms_migspayment_pgsetup` | Payment Gateway | Reference to Gateway Setup record |
| Customer Payment | `custrecord_az_cms_migspayment_custpay` | Customer Payment | Customer payment record reference |
| Logs | `custrecord_az_cms_migspayment_logs` | Log | ResultMessage from order status API |
| Created At | `custrecord_az_cms_migspayments_createdat` | Created At | Date of MIGS record update |
| Check Number | `custrecord_az_cms_migspayment_receiptno` | Receipt No. | Receipt number (default: `1111`) |
| Reprocess Payment | `custrecord_az_cms_migs_get_paymentstatus` | Get Order Status - Tech | Checkbox — triggers order status recheck when set |
| Generate Tech Fee | `custrecord_az_cms_migs_regen_techfee` | Regenerate Tech Fee | Checkbox — triggers tech fee regeneration when set |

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
| 9 | The Customer Portal Suitelet (`az_cms_sl_paymentgateway.js`) currently uses the legacy `az_cms_tech_fee.js` library. Migration to the new PaymentGateway module is pending; timeline and scope to be agreed | **OPEN — Action Required** | Technical Team / Business Team |
| 10 | The Payment Link Suitelet (`az_cms_sl_paymentlink.js`) currently uses the legacy `az_cms_tech_fee.js` library and hardcodes Invoice Type as Utility (2). Migration to the new PaymentGateway module is pending; timeline and scope to be agreed | **OPEN — Action Required** | Technical Team / Business Team |
| 11 | The Customer Payment Forms channel (`az_cms_sl_customer_payment_forms.js`) hardcodes `invoiceTypeId = 1` (Association only). Confirm whether other invoice types are in scope for this channel | **To Confirm** | Business Team |
| 12 | The QPF Redirect Page (`az_cms_sl_qpf_redirect_page.js`) calls the Network International order status API directly and does not use the shared PaymentGateway callback handler. Confirm whether this channel should be unified through the shared callback pipeline | **To Confirm** | Technical Team |
| 13 | Normal Gateway mode serves as a fallback for Tech Fee Split. The procedure for switching a building from Tech Fee Split to Normal mode (Gateway Setup record update) must be documented in the Operations Runbook before go-live | **OPEN — Action Required** | Functional Consultant / Technical Team |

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

## 19. Payment Channel Integration Details

This section documents each of the four payment channels that use (or will use) the PaymentGateway module, their current implementation state, and how they integrate with the shared infrastructure.

---

### 19.1 Channel 1 — Customer Payment Form (Quick Pay Form)

| Property | Detail |
|---|---|
| **Entry Script** | `Customer Payment Forms/az_cms_sl_customer_payment_forms.js` |
| **Redirect Handler** | `Customer Payment Forms/az_cms_sl_qpf_redirect_page.js` |
| **Module Used** | `PaymentGateway/main/az_cms_lib_payment_gateway_module` (new) |
| **Integration Status** | ✅ Live on new PaymentGateway module |
| **Invoice Type** | Hardcoded: `1` (Association only) |
| **Authentication** | OTP-based (email or SMS) |

**Flow:**
1. Customer lands on the Quick Pay Form (public Suitelet, no NetSuite login required).
2. Customer enters their registered **email or phone number**; a reCAPTCHA check is enforced.
3. An **OTP is generated and sent** (email or SMS). OTP records are stored in NetSuite and have a short expiry (managed by `az_cms_sch_qpf_expireotp.js` scheduled script).
4. Customer enters the OTP, which is verified against the stored record.
5. On successful OTP verification, the customer sees their **open invoices** filtered by building.
6. Customer selects invoices and submits. The script calls `paymentGateway.processPayment()` — the full PaymentGateway module — to create the payment order and MIGS record.
7. Customer is redirected to Network International hosted checkout.
8. On return, the **QPF Redirect Page** (`az_cms_sl_qpf_redirect_page.js`) retrieves the MIGS record and checks the order status directly via the Network International API, then renders a success/failure page.

**Notes:**
- The test customer (internal ID `30161`) has a special code path that forces invoice amounts to `1` AED for testing purposes.
- The QPF redirect handler calls the Network International order status API independently (does not use the shared `PaymentCallbackHandler`). This is a known divergence from the new module pattern.

---

### 19.2 Channel 2 — DCM Mobile APP (RESTlet API)

| Property | Detail |
|---|---|
| **Entry Script** | `PaymentGateway/channels/az_cms_rl_payment_restlet.js` |
| **Redirect Handler** | `PaymentGateway/suitlets/az_cms_sl_payment_redirect.js` |
| **Module Used** | `PaymentGateway/main/az_cms_lib_payment_gateway_module` (new) |
| **Integration Status** | ✅ Live on new PaymentGateway module |
| **Invoice Type** | Dynamic — passed by caller |
| **Authentication** | NetSuite session token (RESTlet requires authorised caller) |

**Flow:**
1. Mobile app sends a `POST` request to the RESTlet with `buildingId`, `invoiceTypeId`, `customerId`, and an `invoices` array.
2. RESTlet delegates to `paymentGateway.processPayment()`.
3. Response includes `PaymentLink` URL, `OrderReference`, gateway type, and amounts.
4. App opens the `PaymentLink` in an in-app browser.
5. On completion, Network International redirects to the Payment Redirect Suitelet.
6. Redirect Suitelet runs the full `PaymentCallbackHandler` pipeline (including tech fee creation if applicable) and renders the result page.

**Endpoints exposed:**

| Method | Purpose | Key Parameters |
|---|---|---|
| `POST` | Create payment order | `buildingId`, `invoiceTypeId`, `customerId`, `invoices[]` |
| `GET` | Check payment status | `orderRef`, `buildingId`, `invoiceType` |
| `GET` | Get tech fee message | `action=getTechFeeMessage`, `buildingId`, `invoiceType`, `baseAmount` |

---

### 19.3 Channel 3 — Customer Portal

| Property | Detail |
|---|---|
| **Entry Script** | `az_cms_sl_paymentgateway.js` |
| **Redirect Handler** | `az_cms_sl_redirect_page.js` (legacy) |
| **Module Used** | `az_cms_tech_fee.js` (legacy shared library) |
| **Integration Status** | ⏳ Pending migration to new PaymentGateway module |
| **Invoice Type** | Dynamic — selected by customer via UI dropdown |
| **Authentication** | NetSuite login session (tenant role `1032` or owner role `1042`) |

**Current (Legacy) Flow:**
1. Logged-in customer navigates to the Portal Suitelet.
2. The Suitelet renders a form with **Building**, **Unit**, and **Invoice Type** filters.
3. Customer selects invoices from the filtered list and submits.
4. The script calls the legacy `az_cms_tech_fee.js` library to create the payment order directly against the Network International API using hardcoded outlet IDs from the Building record.
5. A MIGS record is created and the customer is redirected to the payment checkout URL.

**Post-Migration (Target) Flow:**
- The entry script will call `paymentGateway.processPayment()` from the new module.
- The redirect will be handled by the shared `az_cms_sl_payment_redirect.js` Suitelet.
- Building configuration (outlets, API keys, tech fee %) will be read dynamically from the Gateway Setup and Building records.

**Known Limitations of Current Implementation:**
- Outlet IDs and API keys are read from hardcoded Building record fields rather than the unified Gateway Setup record.
- No maintenance mode check is performed before payment initiation.
- No tech fee split support; all payments go through a single outlet.

---

### 19.4 Channel 4 — Payment Link

| Property | Detail |
|---|---|
| **Entry Script** | `az_cms_sl_paymentlink.js` |
| **Redirect Handler** | Legacy redirect page |
| **Module Used** | `az_cms_tech_fee.js` (legacy shared library) |
| **Integration Status** | ⏳ Pending migration to new PaymentGateway module |
| **Invoice Type** | Hardcoded: `2` (Utility only) |
| **Authentication** | None (public link via UUID) |

**Current (Legacy) Flow:**
1. An administrator generates a payment link containing a **UUID** identifying the unit.
2. Customer opens the link (no login required).
3. The Suitelet reads the unit from the UUID, loads the HTML template from File Cabinet (`SuiteScripts/Payment Link/index.html`), and injects building and unit data.
4. Customer selects invoices and submits.
5. Invoice type is hardcoded as `2` (Utility); the legacy `az_cms_tech_fee.js` library creates the payment order.
6. Customer is redirected to the checkout URL.

**Post-Migration (Target) Flow:**
- Invoice type should be made configurable (not hardcoded).
- The entry script should call `paymentGateway.processPayment()` from the new module.
- The shared redirect Suitelet should handle the payment callback, enabling tech fee support and unified MIGS lifecycle management.

---

### 19.5 Integration Architecture — Current vs Target

```
CURRENT STATE
─────────────────────────────────────────────────────────────────────
Customer Payment Form  ──► PaymentGateway Module  ──► Network Intl
DCM Mobile APP         ──► PaymentGateway Module  ──► Network Intl
Customer Portal        ──► az_cms_tech_fee.js (legacy) ──► Network Intl
Payment Link           ──► az_cms_tech_fee.js (legacy) ──► Network Intl

TARGET STATE (after migration)
─────────────────────────────────────────────────────────────────────
Customer Payment Form  ──►
DCM Mobile APP         ──►
Customer Portal        ──►  PaymentGateway Module  ──► Network Intl
Payment Link           ──►
```

### 19.6 Normal Gateway — Fallback Procedure

The **Normal Gateway** (Gateway Setup ID = 1) is the managed fallback mode for any building experiencing issues with Tech Fee Split processing. It preserves the same single-outlet behaviour as the legacy setup but runs through the new configuration-driven PaymentGateway module.

**When to switch a building to Normal mode:**
- Tech Fee Split outlet is unavailable or rejected by Network International.
- Tech fee configuration is missing or incorrect on the Building record.
- During initial go-live testing before split outlet credentials are provisioned.

**How to switch:**
1. Open the **Gateway Setup record** linked to the affected building.
2. Change the **Gateway Setup ID** to `1` (Normal).
3. Verify the building has a valid **Standard Outlet ID** and **Standard API Key** for the relevant invoice type.
4. Payments will immediately route through the Normal (single-outlet) path on next attempt.

> ⚠️ Switching to Normal mode **disables tech fee collection** for that building. Finance must be notified of any period during which tech fees were not collected.

---

## 20. Sign-Off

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
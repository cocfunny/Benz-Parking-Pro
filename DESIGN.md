# Parking Violation Portal Design

## Architecture Overview
The system is built using a Microservices architecture.
- **Frontend**: Next.js single-page application handling both Officer and Member roles.
- **API Gateway**: Go service that handles authentication (JWT) and routes requests to the respective microservices.
- **Rules Service**: Go service managing the fine calculation formulas and versions. Exposes a synchronous endpoint.
- **Violation Service**: Go service managing violation submission, synchronous fine calculations via Rules Service, photo storage (MinIO), Invoice creation, and querying member violations.
- **Payment Service**: Go service simulating payment processing and maintaining transaction history based on Invoices.
- **Notification Service**: Go service consuming RabbitMQ events to mock sending emails.

## Data Flow Diagram

```mermaid
sequenceDiagram
    participant Officer
    participant API Gateway
    participant Violation Service
    participant Rules Service
    participant MinIO
    participant Database
    participant RabbitMQ
    participant Notification Service

    Officer->>API Gateway: 1. Submit Violation (Sync POST /api/violations)
    API Gateway->>Violation Service: Proxy Request (Sync)
    
    Violation Service->>MinIO: Upload Photo (Sync)
    Violation Service->>Rules Service: 2. Calculate Fine (Sync POST /api/rules/calculate)
    Rules Service-->>Violation Service: Return Fine & Multipliers
    
    Violation Service->>Database: 3. Save Violation (with Snapshot) & Invoice (UNPAID)
    Violation Service-->>Officer: Returns 200 OK (Violation saved)

    Violation Service->>RabbitMQ: 4. Publish 'violation.created' (Async)
    RabbitMQ->>Notification Service: 5. Consume Event (Async)
    Notification Service->>Notification Service: Print Mock Email Log
```

Payment Flow:
```mermaid
sequenceDiagram
    participant Member
    participant API Gateway
    participant Payment Service
    participant Database
    participant RabbitMQ
    participant Violation Service

    Member->>API Gateway: 6. Pay Invoice (Sync POST /api/payments/charge)
    API Gateway->>Payment Service: Proxy Request (Sync)
    
    Payment Service->>Database: 7. Save Transaction (SUCCESS/FAILED)
    Payment Service-->>Member: Returns transaction status

    Payment Service->>RabbitMQ: 8. Publish 'payment.completed' (Async if success)
    RabbitMQ->>Violation Service: 9. Consume 'payment.completed' (Async)
    Violation Service->>Database: Update Invoice (Status: PAID)
```

## Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    users {
        int id PK
        varchar username
        varchar password
        varchar role
        varchar license_plate
    }

    rules {
        int id PK
        int version UK
        timestamp created_at
        numeric base_expired_meter
        numeric base_no_parking
        numeric base_blocking_hydrant
        numeric base_disabled_spot
        numeric time_multiplier_day
        numeric time_multiplier_night
        numeric repeat_multiplier_0
        numeric repeat_multiplier_1
        numeric repeat_multiplier_2_plus
    }

    violations {
        int id PK
        varchar license_plate
        varchar violation_type
        varchar location
        timestamp timestamp
        text photo_url
        int rule_version FK
        %% Calculation Snapshot
        numeric base_amount
        numeric time_multiplier
        numeric repeat_multiplier
        numeric fine_amount
    }

    invoices {
        varchar id PK
        int violation_id FK
        numeric amount
        varchar status
        timestamp created_at
    }

    transactions {
        int id PK
        varchar invoice_id FK
        numeric amount
        varchar status
        varchar transaction_id
        timestamp created_at
    }

    violations }o--o| rules : "uses rule version snapshot"
    invoices ||--|| violations : "bills for"
    transactions }o--|| invoices : "pays for"
    users |o--o{ violations : "has (via license_plate)"
```

*(Note: Raw Draw.io XML files `data_flow.drawio` and `erd.drawio` are provided in the `design/` directory. PNG exports are also included).*

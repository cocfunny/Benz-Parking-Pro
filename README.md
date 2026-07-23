## 👨‍💻 Developer Profile

<div align="center">

### BENI SOPIAN

[![Email](https://img.shields.io/badge/Email-beni.sopian89@gmail.com-D14836?style=for-the-badge&logo=gmail&logoColor=white)](mailto:beni.sopian89@gmail.com)
[![WhatsApp](https://img.shields.io/badge/WhatsApp-+62--896--7155--0071-25D366?style=for-the-badge&logo=whatsapp&logoColor=white)](https://wa.me/6289671550071)
[![Portfolio](https://img.shields.io/badge/Portfolio-Visit_Website-4A90E2?style=for-the-badge&logo=vercel&logoColor=white)](https://beni-sopian.vercel.app/)

</div>

---

<br>

# Parking Violation Portal

This repository contains the backend and frontend for the Parking Violation Portal.

## Architecture
- **Frontend**: Next.js, React, Tailwind CSS.
- **Backend Services**: Go, Fiber framework.
  - `api-gateway`: Port 3000
  - `violation-service`: Port 3001
  - `rules-service`: Port 3002
  - `payment-service`: Port 3003
  - `notification-service`: No external port, consumes RabbitMQ
- **Infrastructure**: PostgreSQL, RabbitMQ, MinIO (S3-compatible Object Storage).

## Prerequisites
- Docker & Docker Compose

## How to Run Locally

Follow these steps to run the application on your local machine:

**Step 1: Setup Environment Variables**
The backend requires environment variables to connect to the infrastructure. We have provided an example file.
Navigate to the `backend/` directory and copy `.env.example` to `.env`:
```bash
# On Windows (PowerShell)
Copy-Item backend/.env.example backend/.env

# On Mac/Linux
cp backend/.env.example backend/.env
```
*(No need to change the values, the default configuration works seamlessly with Docker).*

**Step 2: Build and Start Services**
From the root directory of the project, run the following Docker Compose command to build and start all infrastructure, backend microservices, and the frontend:
```bash
docker compose up --build -d
```

**Step 3: Wait for Initialization**
Wait about 10-15 seconds for:
- PostgreSQL to initialize the database and tables (`init-db.sql`).
- MinIO to automatically create the `violations` public bucket.
- Go backend services and Next.js frontend to finish compiling and starting.

**Step 4: Access the Application**
Once everything is running smoothly, you can open your browser and navigate to:
- **Frontend Portal**: [http://localhost:4000](http://localhost:4000)
- **API Gateway**: [http://localhost:3000](http://localhost:3000)

**Troubleshooting / Resetting Containers**
If you encounter errors during build, or if you want to completely reset the database and clear all MinIO files, you can stop and wipe all containers and volumes by running:
```bash
docker compose down -v
```
After running this command, you can start fresh again using `docker compose up --build -d`.

## Default Credentials
- **Officer**: `officer1` / `pass123`
- **Member**: `member1` / `pass123`

## Infrastructure Access & Credentials
The following credentials and ports are configured in `docker-compose.yml` for local development.

### 🐘 PostgreSQL Database
- **Host / Port**: `localhost:5433`
- **User**: `root`
- **Password**: `password`
- **Database**: `parking_portal`

### 🐰 RabbitMQ (Message Broker)
- **Management UI**: [http://localhost:15672](http://localhost:15672)
- **AMQP Port**: `5672`
- **User**: `user`
- **Password**: `password`

### 🪣 MinIO (Object Storage)
- **Console UI**: [http://localhost:9001](http://localhost:9001)
- **API Port**: `9000`
- **Root User (Access Key)**: `root`
- **Root Password (Secret Key)**: `password`
- **Buckets Created Automatically**: `violations` (Public access allowed)

## Assumptions & Trade-offs
1. **Authentication**: Implemented a simple JWT-based auth inside the API Gateway, storing static users in the PostgreSQL DB initialized via `init-db.sql`.
2. **File Storage**: Used MinIO running in Docker Compose to fulfill the "object storage" requirement for photos.
3. **Synchronous Fine Calculation**: Violation submission triggers a synchronous HTTP call to the `rules-service` to immediately fetch the active rule and past violations. This ensures the fine is explicitly captured and stored atomically.
4. **Asynchronous Notification**: After the violation is saved and the invoice is created, an asynchronous `violation.created` event is published to RabbitMQ. The `notification-service` consumes this and mocks an email notification log.
5. **Invoice Entity**: Separated `Violation` and `Invoice` to match the exact `PaymentService.charge(invoice_id, amount, scenario)` signature properly.

## Design Documents
The design documents have been created with draw.io to specifically address architectural constraints:

**1. Data Flow Diagram** (`design/data_flow.drawio`)
- Illustrates how a violation moves from inspector submission (Frontend) through the API Gateway, Fine Calculation (Rules Service), Invoice creation (Violation Service), Notification, and Payment.
- Explicitly distinguishes between **Synchronous (Sync)** calls (HTTP requests) and **Asynchronous (Async)** calls (RabbitMQ events).
- Utilizes swimlanes to clearly separate module boundaries (Frontend vs Backend Microservices vs Infrastructure).

**2. Entity Relationship Diagram** (`design/erd.drawio`)
- Details entities, relationships, and key fields.
- Explicitly denotes the **Calculation Snapshot** on the `violations` transaction table, showcasing how the calculated fine and multipliers are frozen to the specific rule version at the time of the violation.

Additional documentation in `DESIGN.md` includes the equivalent Mermaid diagrams for quick reference.

> **Note**: To view the raw designs as images, you can open the `.drawio` files in [draw.io](https://app.diagrams.net/) and export them as PNG/JPEG.

## Developer Contact

**Beni Sopian**  
Senior Full Stack Software Engineer Candidate

- **Email:** [beni.sopian89@gmail.com](mailto:beni.sopian89@gmail.com)
- **Portfolio:** [https://beni-sopian.vercel.app/](https://beni-sopian.vercel.app/)
- **LinkedIn:** [https://id.linkedin.com/in/benzshaddow](https://id.linkedin.com/in/benzshaddow)
- **GitHub:** [https://github.com/cocfunny](https://github.com/cocfunny)

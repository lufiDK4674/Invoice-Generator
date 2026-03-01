# Invoice Generator

A full-stack Invoice Generator web application built with:

- **Frontend**: React 18 + Vite + TailwindCSS
- **Backend**: Python FastAPI
- **Database**: PostgreSQL
- **PDF Generation**: ReportLab

---

## Features

- Create, view, edit, and delete invoices
- Dynamic line items with automatic total calculation
- Amount in words (Indian Rupees)
- Professional PDF generation (download + print)
- INR currency formatting with Indian number grouping
- Footer badges (Organic, Chemical Free, etc.)
- Organization logo support
- Responsive UI

---

## Project Structure

```
Invoice Generator/
├── backend/
│   ├── main.py               # FastAPI app entry point
│   ├── models.py             # SQLAlchemy ORM models
│   ├── schemas.py            # Pydantic request/response schemas
│   ├── database.py           # DB engine, session, settings
│   ├── routers/
│   │   └── invoices.py       # Invoice CRUD + PDF endpoints
│   ├── services/
│   │   └── pdf_generator.py  # ReportLab PDF generation
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env                  # ← copy from .env.example
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── invoices.js       # Axios API client
│   │   ├── components/
│   │   │   ├── InvoiceForm.jsx   # Controlled form with react-hook-form
│   │   │   ├── InvoicePreview.jsx # Printable HTML preview
│   │   │   └── Spinner.jsx
│   │   ├── pages/
│   │   │   ├── InvoiceListPage.jsx
│   │   │   ├── CreateInvoicePage.jsx
│   │   │   ├── InvoiceDetailPage.jsx
│   │   │   └── EditInvoicePage.jsx
│   │   ├── utils/
│   │   │   └── helpers.js    # INR formatter, amount in words, etc.
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── Dockerfile
│   └── nginx.conf
│
├── docker-compose.yml
└── README.md
```

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/invoices/` | Create new invoice |
| `GET` | `/api/invoices/` | List all invoices |
| `GET` | `/api/invoices/{id}` | Fetch single invoice |
| `PUT` | `/api/invoices/{id}` | Update invoice |
| `DELETE` | `/api/invoices/{id}` | Delete invoice |
| `GET` | `/api/invoices/{id}/pdf` | Download PDF |

Interactive API docs available at `http://localhost:8000/docs` when the backend is running.

---

## Running Locally (Without Docker)

### Prerequisites

- Python 3.11+
- Node.js 18+
- PostgreSQL 14+ running locally

### 1. Set up PostgreSQL

Create a database:

```sql
CREATE DATABASE invoice_db;
```

### 2. Backend

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
copy .env.example .env   # Windows
# cp .env.example .env   # macOS/Linux
# Edit .env with your PostgreSQL credentials

# Run the server (tables are auto-created on startup)
uvicorn main:app --reload --port 8000
```

Backend will be available at `http://localhost:8000`.
Swagger UI at `http://localhost:8000/docs`.

### 3. Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Frontend will be available at `http://localhost:5173`.

---

## Running with Docker

```bash
# From the project root
docker-compose up --build
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:80 |
| Backend API | http://localhost:8000 |
| Swagger UI | http://localhost:8000/docs |
| PostgreSQL | localhost:5432 |

To stop:

```bash
docker-compose down
```

To reset the database volume:

```bash
docker-compose down -v
```

---

## Database Schema

### `invoices`

| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| invoice_number | VARCHAR(50) | Unique |
| date | DATE | |
| org_name | VARCHAR(255) | |
| org_logo_url | VARCHAR(500) | Optional |
| reg_number | VARCHAR(100) | Optional |
| company_contact | TEXT | Optional |
| customer_name | VARCHAR(255) | |
| customer_address | TEXT | |
| subtotal | NUMERIC(15,2) | |
| total | NUMERIC(15,2) | |
| amount_words | TEXT | Auto-generated |
| footer_notes | TEXT | Comma-separated badges |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### `invoice_items`

| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| invoice_id | UUID | FK → invoices.id |
| serial_no | INTEGER | |
| description | VARCHAR(500) | |
| quantity | NUMERIC(10,2) | |
| unit | VARCHAR(50) | e.g. Nos, Kg, L |
| rate | NUMERIC(15,2) | |
| total | NUMERIC(15,2) | qty × rate |

---

## Environment Variables

### Backend (`backend/.env`)

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/invoice_db
ALLOWED_ORIGINS=http://localhost:5173
```

---

## Tech Choices

| Decision | Choice | Reason |
|----------|--------|--------|
| PDF library | ReportLab | Pure Python, no browser/wkhtmltopdf dependency, good table support |
| ORM | SQLAlchemy 2.x | Industry standard, supports async later |
| Validation | Pydantic v2 | Fast, integrates with FastAPI |
| Form state | react-hook-form | Minimal re-renders, easy validation |
| HTTP client | Axios | Interceptors, blob response type for PDF |
| Print | react-to-print | Simple ref-based print without iframe hacks |

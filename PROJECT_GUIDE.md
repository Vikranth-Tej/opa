# MONOCHROME // Next.js + FastAPI + MySQL (opa_customer_db)

A minimalist, high-contrast e-commerce web platform engineered with **Next.js (App Router)** on the frontend and **FastAPI (Python)** on the backend, integrated with a **MySQL** database (`opa_customer_db`).

> **Design Specification:** Strict Black & White Wireframe Line Art. Zero colors used—only pure black (`#000000`), white (`#FFFFFF`), sharp borders, and monospaced accents.

---

## 1. Architectural Stack

| Layer | Technology | Details |
| :--- | :--- | :--- |
| **Frontend** | **Next.js 14+ (App Router)** | TypeScript, Tailwind CSS, Strict B&W line-art components, no colors. |
| **Backend** | **FastAPI (Python 3.10+)** | Uvicorn ASGI server, SQLAlchemy 2.0 ORM, PyMySQL, Pydantic v2. |
| **Authentication** | **JWT + Bcrypt** | Role-Based Access Control (RBAC): `admin` and `user` privileges. |
| **Database** | **MySQL Server 8.0** | Database: `opa_customer_db`, credentials configured in `.env`. |
| **Catalog** | **15 Pre-Seeded Products** | Minimalist workspace, audio, stationery, and lifestyle objects. |

---

## 2. Directory Structure

```
OPA/
├── backend/                        # FastAPI (Python Backend)
│   ├── .env                        # Database connection & JWT secrets
│   ├── .env.example                # Environment variables template
│   ├── requirements.txt            # Python dependencies
│   ├── database.py                 # SQLAlchemy engine (MySQL + auto-fallback)
│   ├── models.py                   # ORM Models (User, Product, Order, OrderItem)
│   ├── schemas.py                  # Pydantic schemas for request/response
│   ├── auth.py                     # Bcrypt password hashing & JWT RBAC guards
│   ├── seed_data.py                # 15 products & default demo accounts
│   └── main.py                     # FastAPI application & REST endpoints
│
├── frontend/                       # Next.js Frontend (Strict B&W Lines)
│   ├── .env.local                  # NEXT_PUBLIC_API_URL=http://localhost:8000/api
│   ├── package.json                # Next.js, React, Tailwind dependencies
│   ├── tsconfig.json               # TypeScript configuration
│   ├── tailwind.config.ts          # Pure black and white styling tokens
│   ├── lib/
│   │   └── api.ts                  # Typed client for FastAPI communication
│   └── app/
│       ├── globals.css             # Wireframe borders, lines, sharp edges
│       ├── layout.tsx              # B&W Navbar with Role badges & Cart trigger
│       ├── page.tsx                # Catalog (15 products, search, cart drawer)
│       ├── login/page.tsx          # Login page with 1-click demo credential fills
│       ├── signup/page.tsx         # Registration page with User/Admin selector
│       └── admin/page.tsx          # Admin console (Metrics, Product CRUD, User RBAC)
│
├── schema.sql                      # Complete MySQL importable SQL dump
└── PROJECT_GUIDE.md                # Quickstart and operational documentation
```

---

## 3. Quickstart & Installation

### Step 1: Start the FastAPI Backend

Open a terminal in the `backend` directory:

```bash
cd backend

# (Optional) Create and activate virtual environment
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# Install Python requirements
pip install -r requirements.txt

# Start FastAPI server
python main.py
```

- **Backend API:** `http://localhost:8000`
- **Interactive Swagger Documentation:** `http://localhost:8000/docs`
- **Database Synchronization:** The backend will automatically create the `opa_customer_db` database and all tables, and seed the 15 products and demo users upon first startup!

---

### Step 2: Start the Next.js Frontend

Open a second terminal in the `frontend` directory:

```bash
cd frontend

# Install Node dependencies
npm install

# Start Next.js development server
npm run dev
```

- **Storefront URL:** `http://localhost:3000`
- **Login Page:** `http://localhost:3000/login`
- **Signup Page:** `http://localhost:3000/signup`
- **Admin Console:** `http://localhost:3000/admin`

---

## 4. Pre-Configured Demo Credentials

The login page includes 1-click buttons to instantly populate credentials:

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@monochrome.com` | `admin123` | Full access to `/admin`: Add, Edit, Delete products, promote/demote user roles, inspect all customer orders. |
| **Customer** | `user@monochrome.com` | `user123` | Storefront access: Filter catalog, add products to cart, and place orders. |

You can also create new accounts on the `/signup` page and select either `USER` or `ADMIN` role.

---

## 5. MySQL Database Configuration (`backend/.env`)

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=********
DB_NAME=opa_customer_db
```

If you wish to inspect or run the SQL schema directly in MySQL Workbench or CLI:
```bash
mysql -u root -p******** < schema.sql
```

---

## 6. Features & Capabilities

1. **Strict Black & White Aesthetic**:
   - Zero color accents: no green buttons, no red badges, no blue links.
   - High-contrast 1px/2px solid black borders, wireframe cards, sharp `rounded-none` edges.
   - Inverting buttons: White background with black border inverts to solid black on hover.
   - Grayscale-forced imagery with high contrast.

2. **15 Curated Catalog Products**:
   - Workspace (Monolith Mechanical Keyboard, Obsidian Felt Desk Mat, Concrete Pen Holder, Laptop Stand)
   - Audio (Noir Studio Headphones)
   - Accessories (Bauhaus Watch, MagSafe Aluminum Dock, Titanium Carabiner, RFID Cardholder)
   - Stationery (Carbon Fiber Fountain Pen, Archival Dot-Grid Notebook)
   - Lifestyle & Lighting (Matte Ceramic Pour-Over, Heavyweight Tote, Architect Arm Lamp, Geometric Planter)

3. **Live Cart & Checkout Flow**:
   - Slide-out cart drawer with item quantity adjustments (`+` / `-`).
   - Checkout commits order records to MySQL `orders` and `order_items` tables.

4. **Dedicated Administrator Dashboard (`/admin`)**:
   - Protected by `get_current_admin` RBAC dependency.
   - Real-time metric cards (Total Revenue, Total Orders, Products in Catalog, Accounts).
   - Full CRUD modal dialog for creating, editing, and deleting products.
   - User Role Manager allowing dynamic promotion/demotion between `admin` and `user`.

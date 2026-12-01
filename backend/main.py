import os
from contextlib import asynccontextmanager
from decimal import Decimal
from typing import List, Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from auth import (
    create_access_token,
    get_current_admin,
    get_current_user,
    hash_password,
    verify_password,
)
from database import Base, DB_NAME, IS_MYSQL, get_db, get_engine
from models import Order, OrderItem, Product, User
from schemas import (
    AdminStatsResponse,
    OrderCreate,
    ProductCreate,
    ProductResponse,
    ProductUpdate,
    RoleUpdate,
    Token,
    UserCreate,
    UserLogin,
    UserResponse,
)
from seed_data import seed_database

load_dotenv()


# ── Lifespan: runs once at startup and once at shutdown ───────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    print("\n[STARTUP] Synchronising database schema...")
    # get_engine() triggers lazy init (MySQL or SQLite fallback)
    Base.metadata.create_all(bind=get_engine())

    # Seed inside a plain session — no context-manager tricks needed
    db = next(get_db())
    try:
        seed_database(db)
    finally:
        db.close()

    yield  # ← app runs here

    print("[SHUTDOWN] FastAPI server stopped.")


# ── App ───────────────────────────────────────────────────────────────────
app = FastAPI(
    title="OPA Monochrome Storefront API",
    description="FastAPI + MySQL + JWT RBAC — strict black & white e-commerce backend",
    version="1.0.0",
    lifespan=lifespan,
)

_origins = os.getenv(
    "CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in _origins],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Health ────────────────────────────────────────────────────────────────
@app.get("/api/health")
def health_check():
    return {
        "status": "ONLINE",
        "theme": "STRICT_BLACK_AND_WHITE",
        "database": DB_NAME,
        "is_mysql": IS_MYSQL,
    }


# ── Auth ──────────────────────────────────────────────────────────────────
@app.post("/api/auth/signup", response_model=Token, status_code=201)
def signup(payload: UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == payload.email.lower()).first():
        raise HTTPException(409, "An account with this email already exists.")

    new_user = User(
        name=payload.name.strip(),
        email=payload.email.lower().strip(),
        password_hash=hash_password(payload.password),
        role="admin" if payload.role == "admin" else "user",
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    token = create_access_token(
        {"id": new_user.id, "email": new_user.email, "role": new_user.role}
    )
    return {"access_token": token, "token_type": "bearer", "user": new_user}


@app.post("/api/auth/login", response_model=Token)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(401, "Invalid email or password.")

    token = create_access_token(
        {"id": user.id, "email": user.email, "role": user.role}
    )
    return {"access_token": token, "token_type": "bearer", "user": user}


@app.get("/api/auth/me", response_model=UserResponse)
def me(user: User = Depends(get_current_user)):
    return user


@app.get("/api/auth/demo-users")
def demo_users():
    return {
        "admin": {"email": "admin@monochrome.com", "password": "admin123"},
        "user":  {"email": "user@monochrome.com",  "password": "user123"},
    }


# ── Products ──────────────────────────────────────────────────────────────
# IMPORTANT: /categories MUST come before /{product_id} to avoid being
# matched as an integer path param.

@app.get("/api/products/categories")
def get_categories(db: Session = Depends(get_db)):
    rows = db.query(Product.category).distinct().all()
    return {"categories": ["All"] + [r[0] for r in rows if r[0]]}


@app.get("/api/products")
def list_products(
    category: Optional[str] = None,
    search: Optional[str] = None,
    sort: Optional[str] = None,
    db: Session = Depends(get_db),
):
    q = db.query(Product)

    if category and category.lower() != "all":
        q = q.filter(func.lower(Product.category) == category.lower())

    if search and search.strip():
        term = f"%{search.strip().lower()}%"
        q = q.filter(
            or_(
                func.lower(Product.name).like(term),
                func.lower(Product.description).like(term),
                func.lower(Product.category).like(term),
            )
        )

    if sort == "price_asc":
        q = q.order_by(Product.price.asc())
    elif sort == "price_desc":
        q = q.order_by(Product.price.desc())
    elif sort == "name_asc":
        q = q.order_by(Product.name.asc())
    else:
        q = q.order_by(Product.id.asc())

    products = q.all()
    return {"count": len(products), "products": products}


@app.get("/api/products/{product_id}", response_model=ProductResponse)
def get_product(product_id: int, db: Session = Depends(get_db)):
    prod = db.query(Product).filter(Product.id == product_id).first()
    if not prod:
        raise HTTPException(404, "Product not found.")
    return prod


@app.post("/api/products", response_model=ProductResponse, status_code=201)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
):
    prod = Product(
        name=payload.name.strip(),
        category=payload.category.strip(),
        price=payload.price,
        description=payload.description.strip(),
        stock=payload.stock or 50,
        image_url=payload.image_url.strip(),
    )
    db.add(prod)
    db.commit()
    db.refresh(prod)
    return prod


@app.put("/api/products/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: int,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
):
    prod = db.query(Product).filter(Product.id == product_id).first()
    if not prod:
        raise HTTPException(404, "Product not found.")

    for field, val in payload.model_dump(exclude_unset=True).items():
        setattr(prod, field, val.strip() if isinstance(val, str) else val)

    db.commit()
    db.refresh(prod)
    return prod


@app.delete("/api/products/{product_id}")
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
):
    prod = db.query(Product).filter(Product.id == product_id).first()
    if not prod:
        raise HTTPException(404, "Product not found.")
    db.delete(prod)
    db.commit()
    return {"message": f"Product #{product_id} deleted."}


# ── Orders ────────────────────────────────────────────────────────────────
@app.post("/api/orders", status_code=201)
def place_order(
    payload: OrderCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if not payload.items:
        raise HTTPException(400, "Order must contain at least one item.")

    total = payload.totalAmount or sum(
        it.price * it.quantity for it in payload.items
    )

    order = Order(user_id=user.id, total_amount=total, status="completed")
    db.add(order)
    db.commit()
    db.refresh(order)

    db.add_all([
        OrderItem(
            order_id=order.id,
            product_id=it.productId,
            quantity=it.quantity,
            price_per_unit=it.price,
        )
        for it in payload.items
    ])
    db.commit()

    return {
        "message": "Order placed successfully.",
        "orderId": order.id,
        "totalAmount": float(order.total_amount),
        "itemCount": len(payload.items),
    }


@app.get("/api/orders")
def get_orders(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if user.role == "admin":
        orders = db.query(Order).order_by(Order.created_at.desc()).all()
    else:
        orders = (
            db.query(Order)
            .filter(Order.user_id == user.id)
            .order_by(Order.created_at.desc())
            .all()
        )

    return {
        "count": len(orders),
        "orders": [
            {
                "id": o.id,
                "user_id": o.user_id,
                "total_amount": float(o.total_amount),
                "status": o.status,
                "created_at": o.created_at.isoformat() if o.created_at else None,
                "user_name": o.user.name if o.user else "Customer",
                "user_email": o.user.email if o.user else "",
            }
            for o in orders
        ],
    }


# ── Admin ─────────────────────────────────────────────────────────────────
@app.get("/api/admin/stats", response_model=AdminStatsResponse)
def admin_stats(
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
):
    total_users    = db.query(User).count()
    admin_count    = db.query(User).filter(User.role == "admin").count()
    total_products = db.query(Product).count()
    total_stock    = db.query(func.sum(Product.stock)).scalar() or 0
    total_orders   = db.query(Order).count()
    total_rev      = db.query(func.sum(Order.total_amount)).scalar() or Decimal("0.00")

    return {
        "totalUsers":          total_users,
        "adminCount":          admin_count,
        "customerCount":       total_users - admin_count,
        "totalProducts":       total_products,
        "totalInventoryUnits": int(total_stock),
        "totalOrders":         total_orders,
        "totalRevenue":        Decimal(str(total_rev)),
    }


@app.get("/api/admin/users", response_model=List[UserResponse])
def admin_list_users(
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
):
    return db.query(User).order_by(User.id.asc()).all()


@app.patch("/api/admin/users/{user_id}/role")
def admin_update_role(
    user_id: int,
    payload: RoleUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    if payload.role not in ("admin", "user"):
        raise HTTPException(400, "Role must be 'admin' or 'user'.")
    if user_id == admin.id and payload.role != "admin":
        raise HTTPException(400, "You cannot demote your own admin account.")

    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(404, "User not found.")

    target.role = payload.role
    db.commit()
    return {"message": f"User #{user_id} role updated to '{payload.role}'."}


# ── Entry point ───────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", "8000"))
    host = os.getenv("HOST", "0.0.0.0")
    print(f"\n{'='*55}")
    print(f"  MONOCHROME FASTAPI  →  http://localhost:{port}")
    print(f"  Swagger docs        →  http://localhost:{port}/docs")
    print(f"{'='*55}\n")
    uvicorn.run("main:app", host=host, port=port, reload=True)

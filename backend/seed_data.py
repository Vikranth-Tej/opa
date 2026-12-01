from sqlalchemy.orm import Session
from models import User, Product
from auth import hash_password


INITIAL_PRODUCTS = [
    {
        "id": 1,
        "name": "Monolith Mechanical Keyboard",
        "category": "Workspace",
        "price": 149.00,
        "description": "Tenkeyless minimalist keyboard with matte black CNC anodized aluminum chassis, PBT monochrome keycaps, and silent linear switches.",
        "stock": 35,
        "image_url": "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": 2,
        "name": "Obsidian Wool Felt Desk Mat",
        "category": "Workspace",
        "price": 38.00,
        "description": "Heavyweight 900x400mm anti-fray Australian merino wool felt mat. Designed for high tactile comfort and precision mouse tracking.",
        "stock": 80,
        "image_url": "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": 3,
        "name": "Noir Wireless Studio Headphones",
        "category": "Audio",
        "price": 219.00,
        "description": "Active noise-cancelling over-ear headphones with custom 40mm beryllium drivers, matte charcoal finish, and 45-hour battery life.",
        "stock": 25,
        "image_url": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": 4,
        "name": "Bauhaus Minimalist Watch",
        "category": "Accessories",
        "price": 185.00,
        "description": "Ultra-thin 38mm stainless steel casing, crisp white dial with monochrome tick markers, and a midnight black Milanese mesh strap.",
        "stock": 40,
        "image_url": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": 5,
        "name": "MagSafe Machined Aluminum Dock",
        "category": "Accessories",
        "price": 54.00,
        "description": "Solid billet aluminum charging stand in deep satin black with integrated cable routing and dual-angle viewing orientation.",
        "stock": 60,
        "image_url": "https://images.unsplash.com/photo-1586953208448-b95a79798f07?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": 6,
        "name": "Brutalist Concrete Pen Holder",
        "category": "Workspace",
        "price": 29.00,
        "description": "Hand-cast industrial gray concrete cylinder with non-slip cork base. Perfectly accommodates five standard pens or styluses.",
        "stock": 90,
        "image_url": "https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": 7,
        "name": "Carbon Fiber Precision Fountain Pen",
        "category": "Stationery",
        "price": 72.00,
        "description": "Ultra-lightweight aerospace carbon fiber barrel with black PVD stainless steel medium nib and airtight screw cap.",
        "stock": 45,
        "image_url": "https://images.unsplash.com/photo-1585336261026-4186644199b8?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": 8,
        "name": "Archival Dot-Grid Notebook",
        "category": "Stationery",
        "price": 24.00,
        "description": "A5 hardcover notebook with 192 numbered pages of 160gsm bleed-resistant acid-free paper and dual black ribbon bookmarks.",
        "stock": 110,
        "image_url": "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": 9,
        "name": "Matte Ceramic Pour-Over Dripper",
        "category": "Lifestyle",
        "price": 36.00,
        "description": "Double-walled ceramic coffee dripper finished in rough-textured basalt glaze for optimal heat retention and extraction.",
        "stock": 50,
        "image_url": "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": 10,
        "name": "Titanium EDC Key Carabiner",
        "category": "Accessories",
        "price": 32.00,
        "description": "Grade 5 titanium wire-cut carabiner with integrated bottle pry bar and matte stone-washed black finish.",
        "stock": 75,
        "image_url": "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": 11,
        "name": "Minimalist RFID Slim Cardholder",
        "category": "Accessories",
        "price": 42.00,
        "description": "Full-grain Italian vegetable tanned leather sleeve in onyx black. Holds up to 8 cards with quick-access front thumb slot.",
        "stock": 65,
        "image_url": "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": 12,
        "name": "Heavyweight Canvas Contrast Tote",
        "category": "Lifestyle",
        "price": 34.00,
        "description": "16oz unbleached natural cotton canvas tote bag with reinforced dual black webbing straps and interior zippered drop pocket.",
        "stock": 85,
        "image_url": "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": 13,
        "name": "Architect Balanced Arm Desk Lamp",
        "category": "Lighting",
        "price": 115.00,
        "description": "Counterbalanced steel spring arm with 3000K-6000K stepless dimmable LED strip and matte black powder-coat finish.",
        "stock": 30,
        "image_url": "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": 14,
        "name": "Alabaster Geometric Planter",
        "category": "Home",
        "price": 28.00,
        "description": "Faceted octagonal ceramic pot in matte stark white with drainage tray. Perfect for small succulents or cacti.",
        "stock": 70,
        "image_url": "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": 15,
        "name": "Ergonomic Anodized Laptop Stand",
        "category": "Workspace",
        "price": 58.00,
        "description": "Single-piece 4mm sandblasted aluminum stand providing a 15-degree elevation angle and ventilated cable passthrough.",
        "stock": 55,
        "image_url": "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=800&q=80",
    },
]


def seed_database(db: Session) -> None:
    """Idempotent seed: only inserts if the tables are empty."""

    # 1. Default demo accounts
    if db.query(User).count() == 0:
        db.add_all([
            User(
                name="Administrator",
                email="admin@monochrome.com",
                password_hash=hash_password("admin123"),
                role="admin",
            ),
            User(
                name="Jane Customer",
                email="user@monochrome.com",
                password_hash=hash_password("user123"),
                role="user",
            ),
        ])
        db.commit()
        print("[SEED] Demo accounts created: admin@monochrome.com / user@monochrome.com")

    # 2. 15 curated products
    if db.query(Product).count() == 0:
        db.add_all([
            Product(
                id=p["id"],
                name=p["name"],
                category=p["category"],
                price=p["price"],
                description=p["description"],
                stock=p["stock"],
                image_url=p["image_url"],
            )
            for p in INITIAL_PRODUCTS
        ])
        db.commit()
        print(f"[SEED] {len(INITIAL_PRODUCTS)} products inserted into catalog.")

from sqlalchemy import Column, Integer, String, Text, Numeric, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from database import Base


class User(Base):
    __tablename__ = "users"

    id           = Column(Integer, primary_key=True, index=True)
    name         = Column(String(100), nullable=False)
    email        = Column(String(191), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    # Store role as plain VARCHAR so it works in both MySQL and SQLite
    role         = Column(String(20), nullable=False, default="user")
    created_at   = Column(DateTime, server_default=func.now())

    orders = relationship("Order", back_populates="user", cascade="all, delete-orphan")


class Product(Base):
    __tablename__ = "products"

    id          = Column(Integer, primary_key=True, index=True)
    name        = Column(String(150), nullable=False, index=True)
    category    = Column(String(80),  nullable=False, index=True)
    price       = Column(Numeric(10, 2), nullable=False)
    description = Column(Text, nullable=False)
    stock       = Column(Integer, nullable=False, default=50)
    image_url   = Column(String(500), nullable=False)
    created_at  = Column(DateTime, server_default=func.now())

    order_items = relationship("OrderItem", back_populates="product", cascade="all, delete-orphan")


class Order(Base):
    __tablename__ = "orders"

    id           = Column(Integer, primary_key=True, index=True)
    user_id      = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    total_amount = Column(Numeric(10, 2), nullable=False)
    status       = Column(String(50), nullable=False, default="completed")
    created_at   = Column(DateTime, server_default=func.now())

    user  = relationship("User", back_populates="orders")
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "order_items"

    id             = Column(Integer, primary_key=True, index=True)
    order_id       = Column(Integer, ForeignKey("orders.id",   ondelete="CASCADE"), nullable=False)
    product_id     = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    quantity       = Column(Integer, nullable=False, default=1)
    price_per_unit = Column(Numeric(10, 2), nullable=False)

    order   = relationship("Order",   back_populates="items")
    product = relationship("Product", back_populates="order_items")

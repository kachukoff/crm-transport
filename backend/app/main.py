from contextlib import asynccontextmanager
from fastapi import FastAPI
from app.database import engine, Base
from app.middleware.session import SessionMiddleware
from app import models
from app.routers import users, clients, drivers, vehicles, pricing, routes, orders, dashboard, auth, order_requests


@asynccontextmanager
async def lifespan(app: FastAPI):
  yield

app = FastAPI(
    title="CRM Transport API",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(SessionMiddleware)

# Подключаем роуты
app.include_router(users.router)
app.include_router(clients.router)
app.include_router(drivers.router)
app.include_router(vehicles.router)
app.include_router(pricing.router)
app.include_router(routes.router)
app.include_router(orders.router)
app.include_router(dashboard.router)
app.include_router(auth.router)
app.include_router(order_requests.router)
app.include_router(order_requests.public_router)

@app.get("/health")
async def health_check():
    return {"status": "ok"}

@app.get("/api/db-test")
async def db_test():
   return {"database": "connect"}
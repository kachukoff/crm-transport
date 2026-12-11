import os

import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from app import models # noqa: F401
from app.database import Base, get_db
from app.dependencies import get_current_user
from app.main import app
from app.models.pricing import PricingRule
from app.models.user import User
from app.security import hash_password

TEST_DATABASE_URL = os.getenv(
    'TEST_DATABASE_URL',
    'postgresql+asyncpg://admin:12345678@localhost:5432/crm_test',
)

test_engine = create_async_engine(
    TEST_DATABASE_URL,
    echo=False,
    poolclass=NullPool,
)
TestSession = async_sessionmaker(test_engine, expire_on_commit=False)


@pytest_asyncio.fixture(autouse=True)
async def prepare_database():
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

    async with TestSession() as session:
        session.add(
            User(
                email='admin@example.com',
                full_name='Test Admin',
                role='admin',
                is_active=True,
                is_approved=True,
                password_hash=hash_password('test12345'),
            )
        )
        session.add(
            PricingRule(
                vehicle_type='gazelle',
                base_rate=3000,
                price_per_km=25,
                price_per_kg=1,
            )
        )
        await session.commit()

    yield

    await test_engine.dispose()


@pytest_asyncio.fixture
async def db_session():
    async with TestSession() as session:
        yield session


@pytest_asyncio.fixture
async def client(db_session):
    async with TestSession() as session:
        admin = await session.get(User, 1)

    async def override_get_db():
        yield db_session

    async def override_current_user():
        return admin

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_current_user

    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url='http://test',
    ) as http_client:
        yield http_client

    app.dependency_overrides.clear()


@pytest_asyncio.fixture
async def unauth_client(db_session):
    async def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url='http://test',
    ) as http_client:
        yield http_client

    app.dependency_overrides.clear()
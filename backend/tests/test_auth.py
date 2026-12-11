import pytest

from app.models.user import User
from app.security import hash_password


async def test_login_success(client, monkeypatch):
    async def fake_create_session(user_id):
        return 'test-session-token'

    monkeypatch.setattr(
        'app.routers.auth.create_session',
        fake_create_session,
    )

    response = await client.post(
        '/auth/login',
        json={
            'email': 'admin@example.com',
            'password': 'test12345',
        },
    )

    assert response.status_code == 200
    assert response.json()['email'] == 'admin@example.com'
    assert 'session_token' in response.headers['set-cookie']


async def test_login_wrong_password(client, monkeypatch):
    async def fake_create_session(user_id):
        return 'test-session-token'

    monkeypatch.setattr(
        'app.routers.auth.create_session',
        fake_create_session,
    )

    response = await client.post(
        '/auth/login',
        json={
            'email': 'admin@example.com',
            'password': 'wrong-password',
        },
    )

    assert response.status_code == 401


async def test_pending_user_cannot_login(client, db_session, monkeypatch):
    pending = User(
        email='pending@example.com',
        full_name='Pending User',
        role='manager',
        is_active=True,
        is_approved=False,
        password_hash=hash_password('test12345'),
    )
    db_session.add(pending)
    await db_session.commit()

    async def fake_create_session(user_id):
        return 'test-session-token'

    monkeypatch.setattr(
        'app.routers.auth.create_session',
        fake_create_session,
    )

    response = await client.post(
        '/auth/login',
        json={
            'email': 'pending@example.com',
            'password': 'test12345',
        },
    )

    assert response.status_code == 403
    assert 'ожидает подтверждения' in response.json()['detail']


async def test_register_creates_pending_user(client):
    response = await client.post(
        '/auth/register',
        json={
            'email': 'new-manager@example.com',
            'full_name': 'New Manager',
            'password': 'test12345',
        },
    )

    assert response.status_code == 201
    data = response.json()
    assert data['is_approved'] is False
    assert data['is_active'] is False


async def test_register_rejects_duplicate_email(client):
    payload = {
        'email': 'duplicate@example.com',
        'full_name': 'Duplicate Manager',
        'password': 'test12345',
    }

    first = await client.post('/auth/register', json=payload)
    second = await client.post('/auth/register', json=payload)

    assert first.status_code == 201
    assert second.status_code == 400


async def test_me_requires_auth(unauth_client):
    response = await unauth_client.get('/auth/me')

    assert response.status_code == 401
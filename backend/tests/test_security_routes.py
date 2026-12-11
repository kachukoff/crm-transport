import pytest


@pytest.mark.parametrize(
    'path',
    [
        '/clients/',
        '/drivers/',
        '/vehicles/',
        '/pricing/',
        '/users/',
        '/routes/',
        '/dashboard/summary',
    ],
)
async def test_private_routes_require_auth(unauth_client, path):
    response = await unauth_client.get(path)

    assert response.status_code == 401
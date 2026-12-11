async def test_estimate_returns_price(client):
    response = await client.post(
        '/public/estimate',
        json={
            'from_address': 'Краснодар',
            'to_address': 'Москва',
            'weight_kg': 500,
            'vehicle_type': 'gazelle',
        },
    )

    assert response.status_code == 200

    data = response.json()
    assert data['distance_km'] > 1000
    assert data['estimated_price'] > 0
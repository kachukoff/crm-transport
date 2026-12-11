from app.services.geo import estimate_distance_km


def test_krasnodar_moscow_distance():
    distance = estimate_distance_km('Краснодар', 'Москва')

    assert distance is not None
    assert 1300 < distance < 1450
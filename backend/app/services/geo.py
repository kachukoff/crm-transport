import math
from typing import Optional

CITY_COORDINATES = {
    "барнаул": (53.3548, 83.7697),
    "белгород": (50.5977, 36.5853),
    "брянск": (53.2434, 34.3639),
    "владимир": (56.1290, 40.4070),
    "волгоград": (48.7080, 44.5133),
    "вологда": (59.2205, 39.8915),
    "воронеж": (51.6608, 39.2003),
    "екатеринбург": (56.8389, 60.6057),
    "иваново": (57.0004, 40.9739),
    "ижевск": (56.8527, 53.2045),
    "казань": (55.7961, 49.1064),
    "калуга": (54.5138, 36.2612),
    "кострома": (57.7665, 40.9269),
    "краснодар": (45.0355, 38.9753),
    "курск": (51.7304, 36.1926),
    "липецк": (52.6089, 39.5992),
    "москва": (55.7558, 37.6173),
    "нижний новгород": (56.3269, 44.0059),
    "новгород": (58.5215, 31.2755),
    "новосибирск": (55.0084, 82.9357),
    "омск": (54.9885, 73.3242),
    "оренбург": (51.7682, 55.0976),
    "орел": (52.9651, 36.0785),
    "пенза": (53.1959, 45.0000),
    "пермь": (58.0105, 56.2502),
    "подольск": (55.4318, 37.5459),
    "псков": (57.8194, 28.3318),
    "ростов-на-дону": (47.2357, 39.7015),
    "рязань": (54.6269, 39.6916),
    "самара": (53.1959, 50.1002),
    "санкт-петербург": (59.9343, 30.3351),
    "саратов": (51.5336, 46.0343),
    "смоленск": (54.7818, 32.0401),
    "сочи": (43.6028, 39.7342),
    "тамбов": (52.7212, 41.4523),
    "тверь": (56.8587, 35.9176),
    "тихвин": (59.6445, 33.5425),
    "тула": (54.1961, 37.6182),
    "тюмень": (57.1522, 65.5272),
    "ульяновск": (54.3188, 48.4024),
    "уфа": (54.7388, 55.9721),
    "химки": (55.8902, 37.4297),
    "челябинск": (55.1644, 61.4368),
    "ярославль": (57.6261, 39.8845),
}


def normalize_city(value: str) -> str:
    return value.strip().lower().replace("ё", "е")


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    radius = 6371.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = (
        math.sin(delta_phi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2) ** 2
    )
    return 2 * radius * math.asin(math.sqrt(a))


def estimate_distance_km(from_address: str, to_address: str) -> Optional[float]:
    from_city = normalize_city(from_address)
    to_city = normalize_city(to_address)

    if from_city not in CITY_COORDINATES or to_city not in CITY_COORDINATES:
        return None

    lat1, lon1 = CITY_COORDINATES[from_city]
    lat2, lon2 = CITY_COORDINATES[to_city]
    road_distance = haversine_km(lat1, lon1, lat2, lon2) * 1.15

    return round(road_distance, 1)

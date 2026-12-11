import pytest
from pydantic import ValidationError

from app.schemas.order_request import OrderRequestCreate


def valid_payload(**overrides):
    data = {
        'name': 'ООО Тест',
        'phone': '+7 (999) 123-45-67',
        'from_address': 'Москва',
        'to_address': 'Тула',
        'weight_kg': 100,

    }
    data.update(overrides)
    return data


def test_addresses_are_stripped():
    request = OrderRequestCreate(**valid_payload())

    assert request.from_address == 'Москва'
    assert request.to_address == 'Тула'


def test_same_addresses_are_rejected():
    with pytest.raises(ValidationError):
        OrderRequestCreate(**valid_payload(to_address='Москва'))


def test_zero_weight_is_rejected():
    with pytest.raises(ValidationError):
        OrderRequestCreate(**valid_payload(weight_kg=0))
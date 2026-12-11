from app.security import hash_password, verify_password


def test_hash_is_not_plain_text():
    password_hash = hash_password('test12345')

    assert password_hash != 'test12345'
    assert password_hash.startswith('$argon2')


def test_correct_password_verefies():
    password_hash = hash_password('test12345')

    assert verify_password('test12345', password_hash)


def test_wrong_password_does_not_verify():
    password_hash = password_hash = hash_password('test12345')

    assert not verify_password('wrong12345', password_hash)
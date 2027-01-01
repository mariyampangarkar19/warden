from warden.guards.pii import mask_obj, mask_text, unmask_text


def test_emirates_id_masked_with_and_without_dashes():
    for value in ["784-1990-1234567-1", "784199012345671"]:
        r = mask_text(f"ID {value} on file")
        assert value not in r.text
        assert r.found == ["AE_EMIRATES_ID"]


def test_uae_phone_formats():
    for value in ["+971 50 123 4567", "00971501234567", "050-123-4567", "+971 4 123 4567"]:
        r = mask_text(f"call {value}")
        assert value not in r.text, value
        assert "AE_PHONE" in r.found


def test_iban_masked_before_phone_rule_can_touch_it():
    r = mask_text("pay AE07 0331 2345 6789 0123 456")
    assert r.found == ["AE_IBAN"]


def test_email():
    assert mask_text("mail aisha.k@example.ae").found == ["EMAIL_ADDRESS"]


def test_same_value_same_token():
    a = mask_text("784-1990-1234567-1").text
    b = mask_text("again 784-1990-1234567-1").text
    assert a in b


def test_entity_filter():
    r = mask_text("aisha@example.ae 784-1990-1234567-1", entities=["AE_EMIRATES_ID"])
    assert "aisha@example.ae" in r.text
    assert r.found == ["AE_EMIRATES_ID"]


def test_nested_objects_and_unmask():
    masked, r = mask_obj({"to": ["x@y.ae"], "n": 3})
    assert masked["n"] == 3 and masked["to"][0].startswith("<EMAIL_ADDRESS_")
    vault = {t: v for t, (_, v) in r.vault.items()}
    assert unmask_text(masked["to"][0], vault) == "x@y.ae"


def test_clean_text_untouched():
    assert mask_text("Quarterly report attached.").found == []


def test_token_is_keyed_not_a_plain_hash():
    import hashlib

    value = "784-1990-1234567-1"
    r = mask_text(f"ID {value}")
    plain = hashlib.sha256(value.encode()).hexdigest()
    assert plain[:8] not in r.text and plain[:16] not in r.text

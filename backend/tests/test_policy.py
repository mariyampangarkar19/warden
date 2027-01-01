from warden.guards.policy import parse_policy

POLICY = """
agent: t
tools:
  allow: [read_email, log_*]
  approve: [send_email]
  block: ["*"]
limits:
  max_steps: 3
"""


def test_allow_approve_block():
    p = parse_policy(POLICY)
    assert p.decide("read_email")[0] == "allow"
    assert p.decide("log_to_sheet")[0] == "allow"
    assert p.decide("send_email")[0] == "approve"
    assert p.decide("delete_mailbox")[0] == "block"


def test_step_limit():
    assert parse_policy(POLICY).decide("read_email", step_count=3)[0] == "block"


def test_deny_by_default_without_block_list():
    p = parse_policy("agent: t\ntools:\n  allow: [a]\n  block: []\n")
    assert p.decide("b")[0] == "block"


def test_version_changes_with_content():
    assert parse_policy(POLICY).version != parse_policy(POLICY + "\n# edit").version


def test_tool_names_are_case_sensitive_everywhere():
    p = parse_policy("agent: a\ntools:\n  allow: [send_email]\n")
    assert p.decide("send_email")[0] == "allow"
    assert p.decide("SEND_EMAIL")[0] == "block"

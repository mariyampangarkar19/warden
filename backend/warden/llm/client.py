"""Model client. Every model call goes through here, after PII masking.

`StubClient` answers offline so the whole system runs for free in dev and CI.
`AnthropicClient` is the real one; switch with WARDEN_LLM_PROVIDER=anthropic.
"""

from typing import Any, Protocol

from warden.config import get_settings


class ModelClient(Protocol):
    model: str

    def complete(self, messages: list[dict[str, Any]], system: str | None, max_tokens: int) -> dict[str, Any]: ...


class StubClient:
    model = "stub"

    def complete(self, messages, system=None, max_tokens=512):
        last = messages[-1].get("content", "") if messages else ""
        return {"text": f"[stub reply] I received: {str(last)[:120]}", "usage": {"input": 0, "output": 0}}


class AnthropicClient:
    def __init__(self, model: str):
        import anthropic  # installed with: uv sync --extra llm

        self.model = model
        self._client = anthropic.Anthropic()  # reads ANTHROPIC_API_KEY

    def complete(self, messages, system=None, max_tokens=512):
        kwargs: dict[str, Any] = {"model": self.model, "max_tokens": max_tokens, "messages": messages}
        if system:
            kwargs["system"] = system
        resp = self._client.messages.create(**kwargs)
        text = "".join(b.text for b in resp.content if getattr(b, "type", "") == "text")
        # TODO(stage 2): pass `tools` through and return tool_use blocks so Warden can
        # run each requested tool through the policy check before the agent executes it.
        return {
            "text": text,
            "stop_reason": resp.stop_reason,
            "usage": {"input": resp.usage.input_tokens, "output": resp.usage.output_tokens},
        }


def get_client() -> ModelClient:
    s = get_settings()
    if s.llm_provider == "anthropic":
        return AnthropicClient(s.llm_model)
    return StubClient()

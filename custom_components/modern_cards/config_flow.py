"""Config flow for Modern Cards: a single entry, nothing to configure."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult

from .const import DOMAIN


class ModernCardsConfigFlow(ConfigFlow, domain=DOMAIN):
    """Add Modern Cards once."""

    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()
        if user_input is not None:
            return self.async_create_entry(title="Modern Cards", data={})
        return self.async_show_form(step_id="user")

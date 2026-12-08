"""Modern Cards: lightweight, modern replacements for the default Home Assistant dashboard cards."""

from __future__ import annotations

import logging
from pathlib import Path

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv

from .const import DATA_REGISTERED, DOMAIN, FRONTEND_URL, FRONTEND_URL_BASE, VERSION

_LOGGER = logging.getLogger(__name__)

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)


def _versioned_url() -> str:
    return f"{FRONTEND_URL}?v={VERSION}"


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Serve the card bundle and load it on every dashboard."""
    if getattr(hass, "http", None) is None or "frontend" not in hass.config.components:
        _LOGGER.debug("Frontend not available; cards not registered")
        return True

    from homeassistant.components.frontend import add_extra_js_url  # noqa: PLC0415
    from homeassistant.components.http import StaticPathConfig  # noqa: PLC0415

    registered = hass.data.setdefault(DATA_REGISTERED, {"static": False, "js": False})
    if not registered["static"]:
        path = Path(__file__).parent / "frontend"
        await hass.http.async_register_static_paths([StaticPathConfig(FRONTEND_URL_BASE, str(path), cache_headers=False)])
        registered["static"] = True
    if not registered["js"]:
        add_extra_js_url(hass, _versioned_url())
        registered["js"] = True
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Stop loading the cards on dashboards (the static path stays until restart)."""
    registered = hass.data.get(DATA_REGISTERED)
    if registered and registered.get("js"):
        from homeassistant.components.frontend import remove_extra_js_url  # noqa: PLC0415

        remove_extra_js_url(hass, _versioned_url())
        registered["js"] = False
    return True

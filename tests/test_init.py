"""Config flow and frontend registration."""

from __future__ import annotations

import json
from pathlib import Path
from unittest.mock import patch

from homeassistant import config_entries
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.modern_cards.const import DOMAIN, FRONTEND_URL, VERSION


async def test_user_flow_creates_single_entry(hass: HomeAssistant) -> None:
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    assert result["type"] is FlowResultType.FORM
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["title"] == "Modern Cards"

    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    assert result["type"] is FlowResultType.ABORT


async def test_setup_registers_and_unload_removes_card(hass: HomeAssistant) -> None:
    # The real frontend needs the hass_frontend package, which the test harness lacks: mock it.
    assert await async_setup_component(hass, "http", {})
    hass.config.components.add("frontend")
    entry = MockConfigEntry(domain=DOMAIN, unique_id=DOMAIN)
    entry.add_to_hass(hass)
    with (
        patch("homeassistant.components.frontend.add_extra_js_url") as add_js,
        patch("homeassistant.components.frontend.remove_extra_js_url") as remove_js,
    ):
        assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
        url = f"{FRONTEND_URL}?v={VERSION}"
        add_js.assert_called_once_with(hass, url)

        assert await hass.config_entries.async_unload(entry.entry_id)
        remove_js.assert_called_once_with(hass, url)


def test_card_bundle_exists_and_versions_match() -> None:
    root = Path(__file__).parent.parent / "custom_components" / DOMAIN
    js = (root / "frontend" / "modern-cards.js").read_text()
    assert f'const VERSION = "{VERSION}";' in js
    assert json.loads((root / "manifest.json").read_text())["version"] == VERSION

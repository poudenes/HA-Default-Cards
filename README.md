# Modern Cards for Home Assistant

![Version](https://img.shields.io/badge/version-0.1.0b5-orange) ![Status](https://img.shields.io/badge/status-beta%20%2F%20test-red) ![HACS](https://img.shields.io/badge/HACS-custom-41BDF5)

> [!WARNING]
> **This is a test version (beta).** The cards work in the demo, but they are not yet tested broadly in real Home Assistant installations. Options, card names and the layout can still change between versions without a migration. Don't use it yet on a dashboard you rely on every day. Please report problems via [Issues](https://github.com/poudenes/HA-Default-Cards/issues).

Lightweight, modern versions of the default Home Assistant dashboard cards. The cards are one JavaScript file with no dependencies, and they follow your theme (light and dark).

Every card has an **`accent_color`**. That colour sets the accent of the card and the glow in the background, which runs from the top-right corner to the left. Without `accent_color` the cards use your theme's primary colour.

## Installation (HACS)

1. HACS → ⋮ → *Custom repositories* → add `https://github.com/poudenes/HA-Default-Cards` as type **Integration**.
2. Install **Modern Cards** and restart Home Assistant.
3. *Settings → Devices & services → Add integration → Modern Cards*.

The integration loads the cards on every dashboard. You don't need to add a resource. The cards appear in the card picker as **Modern …**.

## Cards (phase 1)

| Card | `type:` | Replaces |
|---|---|---|
| Tile | `custom:modern-tile-card` | `tile` |
| Entity | `custom:modern-entity-card` | `entity` |
| Entities | `custom:modern-entities-card` | `entities` |
| Button | `custom:modern-button-card` | `button` |
| Glance | `custom:modern-glance-card` | `glance` |
| Heading | `custom:modern-heading-card` | `heading` |
| Light | `custom:modern-light-card` | `light` |
| Thermostat | `custom:modern-thermostat-card` | `thermostat` |
| Sensor | `custom:modern-sensor-card` | `sensor` |
| Gauge | `custom:modern-gauge-card` | `gauge` |
| Media control | `custom:modern-media-control-card` | `media-control` |
| Weather forecast | `custom:modern-weather-forecast-card` | `weather-forecast` |

All cards have a visual editor.

## Common options

| Option | Description |
|---|---|
| `accent_color` | Any CSS colour (`"#4ECDC4"`, `"rgb(255 140 60)"`) or a Home Assistant colour name (`teal`, `deep-orange`, …). |
| `name`, `icon` | Override the entity's name or icon. |
| `tap_action`, `hold_action` | Standard Home Assistant actions (`more-info`, `toggle`, `navigate`, `url`, `perform-action`, `none`). |

## Examples

```yaml
type: custom:modern-tile-card
entity: cover.living_room_blinds
show_controls: true        # open / stop / close; brightness slider for lights; − / + for climates
accent_color: teal
```

```yaml
type: custom:modern-light-card
entity: light.ceiling
use_light_color: true      # the accent follows the light's colour while it is on
```

```yaml
type: custom:modern-entities-card
title: Downstairs
icon: mdi:home
show_header_toggle: true
secondary: last-changed
entities:
  - light.ceiling
  - switch.coffee
  - type: section
    label: Climate
  - sensor.living_temperature
  - entity: lock.front_door
    name: Front door
```

```yaml
type: custom:modern-sensor-card
entity: sensor.living_temperature
hours_to_show: 24
```

```yaml
type: custom:modern-gauge-card
entity: sensor.power
max: 5000
severity: { green: 0, yellow: 2500, red: 4000 }
```

```yaml
type: custom:modern-weather-forecast-card
entity: weather.home
forecast_type: daily       # daily | hourly | twice_daily
forecast_slots: 5
```

<details><summary>All options per card</summary>

- **Tile**: `entity`, `name`, `icon`, `show_state`, `vertical`, `show_controls`, `tap_action`, `icon_tap_action`, `hold_action`
- **Entity**: `entity`, `name`, `icon`, `attribute`, `unit`, `show_last_changed`
- **Entities**: `title`, `icon`, `entities` (string or `{entity, name, icon, attribute, secondary_info, tap_action}`, `{type: section, label}`, `{type: divider}`), `show_header_toggle`, `secondary` (`none` / `last-changed` / `last-updated`)
- **Button**: `entity` (optional), `name`, `icon`, `show_name`, `show_icon`, `show_state`
- **Glance**: `title`, `entities`, `columns`, `show_name`, `show_icon`, `show_state`
- **Heading**: `heading`, `heading_style` (`title` / `subtitle`), `icon`, `badges` (entities), `tap_action`
- **Light**: `entity`, `name`, `icon`, `use_light_color`. A light that supports both colour temperature and colour gets a Kelvin / Colour switch; it opens on the light's current mode. Colour is a rainbow line showing the current hue; drag it sideways to change the hue, or tap it to open a round colour wheel (hue around the circle, saturation from the centre outwards). While you drag the Kelvin slider, the rainbow line or the wheel, the light follows live.
- **Thermostat**: `entity` (climate or water_heater), `name`, `show_modes`
- **Sensor**: `entity`, `name`, `icon`, `hours_to_show`, `graph`, `unit`
- **Gauge**: `entity`, `name`, `min`, `max`, `unit`, `attribute`, `needle`, `severity`
- **Media control**: `entity`, `name`, `show_artwork`, `show_volume`
- **Weather forecast**: `entity`, `name`, `forecast_type`, `forecast_slots`, `show_forecast`, `show_details`

</details>

## Demo

`demo/index.html` shows every card with mock data, without Home Assistant. Serve it from the repository root, for example with `python3 -m http.server`, and open `/demo/`.

## Versions

Version numbers follow `MAJOR.MINOR.PATCH`, with a suffix for test versions:

| Example | Meaning |
|---|---|
| `0.1.0b1`, `0.1.0b2` | Beta (test version) of 0.1.0. Published as a *pre-release*. In HACS, turn on "Show beta versions" to see it. |
| `0.1.0` | Stable release. |
| `0.1.1` | Bug fixes only. |
| `0.2.0` | New cards or options. |
| `1.0.0` | All default cards present and stable. From this version on, breaking changes only come with a new major version. |

While the version starts with `0.`, options can still change. See [CHANGELOG.md](CHANGELOG.md) for the changes per version.

## Roadmap

Phase 2 covers the remaining default cards: alarm panel, humidifier, plant status, to-do list, shopping list, timer list, map, activity (logbook), calendar, history graph, statistic, statistics graph, energy, clock, markdown, webpage, picture cards, area, alert, shortcut, and the stack, grid, conditional and entity-filter cards.

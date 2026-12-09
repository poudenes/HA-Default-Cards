# Changelog

All notable changes to this project. Versions follow `MAJOR.MINOR.PATCH`; `bN` marks a beta (test version).

## [0.1.0b5] – 2026-12-09 · Beta

### Changed
- Light card: the light follows the Kelvin slider, the rainbow line and the colour wheel live while you drag (at most four updates per second, then the final value on release).
- Light card: drag the rainbow line sideways to change the hue directly; a tap still opens or closes the colour wheel.

## [0.1.0b4] – 2026-12-09 · Beta

### Changed
- Light card: the colour swatches are replaced by a rainbow line that shows the current hue. Tapping it opens a round colour wheel: hue around the circle, saturation from the centre outwards. Drag or tap to pick; the colour is sent when you let go.

## [0.1.0b3] – 2026-12-09 · Beta

### Added
- Light card: a Kelvin / Colour switch for lights that support both colour temperature and colour. It shows one control at a time and opens on the light's current mode.

## [0.1.0b2] – 2026-12-08 · Beta

### Changed
- More compact cards: smaller text (about 12%), tighter padding and gaps (about 25%) and smaller icons, buttons, switches and sliders.

## [0.1.0b1] – 2026-12-08 · Beta

First test version (phase 1).

### Added
- Integration `modern_cards`: loads the card bundle on every dashboard automatically; one entry, no configuration.
- Twelve cards: tile, entity, entities, button, glance, heading, light, thermostat, sensor, gauge, media control and weather forecast.
- `accent_color` on every card (CSS colour or HA colour name); default is the theme's primary colour.
- Visual editor for every card, with labels in English and Dutch.
- Demo page with mock data (`demo/index.html`).

### Known limitations
- Only tested in the demo, not yet broadly in real Home Assistant.
- Rows or badges with options (objects) in the entities, glance and heading cards can only be edited in YAML.
- No brand icon yet.

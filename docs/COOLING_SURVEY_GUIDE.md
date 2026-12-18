# Design-hour cooling survey

Use this form to estimate how much cooling a room needs during a representative hot summer hour. Enter the construction year in **Info**, then select the room. Ac-Saas uses the construction period to suggest heat-transfer coefficients for walls, roof, and glazing. The year supplies provisional defaults. Documented thermal values can override them in the building profile.

A **design hour** is a chosen set of conditions for the calculation. Use outdoor temperature, humidity, and sunlight that describe the same scenario. For a real project, get the summer design conditions from an installer, local weather design data, or a thermal study. The postcode field does not look them up.

## What to enter

| Field in Ac-Saas | What it means and how to get it |
| --- | --- |
| **Net exposed walls (m²)** | Measure each exterior wall serving this room. Add width × height, then subtract window and door openings. Exclude partitions against other rooms. Heat transfer depends on the remaining area, its U-value, and the indoor–outdoor temperature difference. |
| **Exposed roof (m²)** | Enter the area of roof or ceiling that forms the room’s upper thermal boundary. For a flat ceiling directly below the outside, use its measured area. For a conditioned room above, enter 0. For an unconditioned attic, confirm the applicable ceiling boundary and thermal assumptions with the installer. |
| **Glazing (m²)** | Add the glazed areas you subtracted from the walls, including glazed doors. Use a consistent area basis with your glazing data. Enter 0 for a room with no glazing. The model calculates both heat transfer and solar gain through this area. |
| **Window sun (W/m²)** | Enter incoming solar irradiance incident on the window plane before the external shading adjustment. Use a design-hour value for the window orientation and tilt from a thermal or solar study. A weather report’s horizontal irradiance needs conversion before it can represent a vertical window. |
| **Solar fraction left (0–1)** | Enter the fraction of solar gain remaining after external shading. Use 1 for no shading reduction, 0.5 for half the gain remaining, and 0 only for a modeled zero solar contribution. If the irradiance already includes shading, enter 1 here to avoid counting the reduction twice. |
| **Outdoor air (m³/h)** | Enter the effective outdoor airflow serving the room from ventilation and infiltration. Use a ventilation schedule, measurements, or an installer’s estimate. An indoor unit’s recirculated airflow is a separate quantity. If the input is given as outdoor air changes per hour, multiply by room volume in m³. |
| **Internal sensible (W)** | Add the heat from people, lights, and equipment expected to be operating at the design hour. Use the sensible portion for people and equipment heat released into the room. |
| **Internal latent (W)** | Enter the moisture-related heat gain from people, cooking, or other indoor sources. Use the latent portion of occupancy and equipment assumptions. Leave blank when unknown. |
| **Outdoor (°C)** | Enter the outdoor dry-bulb temperature for the selected summer design conditions. Use site-specific design data or the conditions in a thermal study. |
| **Indoor (°C)** | Enter the desired room temperature for the same scenario. Lowering this setpoint increases the modeled temperature difference when it is hotter outside. |
| **Outdoor humidity (g/kg)** | Enter grams of water vapour per kilogram of dry outdoor air. Use a published or calculated humidity ratio for the chosen weather condition. If all you have is relative humidity, use a psychrometric calculator with temperature, relative humidity, and atmospheric pressure. |
| **Indoor humidity (g/kg)** | Enter the target indoor humidity ratio in the same units. If you have an indoor target in relative humidity, convert it using the indoor setpoint and atmospheric pressure. Enter both humidity ratios together or leave both blank. |
| **Design conditions source (temperature & humidity)** | Record where the conditions came from, such as a study name and design scenario, or “Demo assumptions” when testing. The form requires this text. It gives the values context and has no numerical effect. |

For multiple windows, this form uses one equivalent glazing group. When the glazing is similar, group the total glazed area and use the area-weighted average of each window’s irradiance × shading fraction. Enter that effective irradiance in **Window sun** and set **Solar fraction left** to 1. Use readings for the same hour. Different glazing properties make this a rough approximation.

## Blank versus zero

Enter **0** when a contribution really is absent. Leave unknown values blank. Required blanks stop the calculation. When glazing is 0, the form skips both solar fields. If internal latent gain is unknown, the app can still display sensible cooling. When there is outdoor airflow, a complete total also requires both humidity ratios. With a documented zero outdoor airflow, the API treats outdoor-air moisture gain as zero.

## Worked example — Dining room

These are fictional inputs for checking the interface. In **Info**, enter construction year **1985** and use the default coefficients.

| Field | Example entry |
| --- | ---: |
| Net exposed walls | 24 m² |
| Exposed roof | 0 m² |
| Glazing | 4 m² |
| Window sun | 450 W/m² |
| Solar fraction left | 0.60 |
| Outdoor air | 60 m³/h |
| Internal sensible | 250 W |
| Internal latent | 120 W |
| Outdoor / indoor temperature | 34 / 25 °C |
| Outdoor / indoor humidity ratio | 15 / 10 g/kg |
| Design conditions source | Demo assumptions |

At the default glazing solar factor of 0.72, solar gain is **4 × 450 × 0.72 × 0.60 = 777.6 W**. This is one part of the room load. The example returns about **1.46 kW sensible cooling** to control temperature and **0.37 kW latent cooling** to remove moisture, for **1.82 kW total** before display rounding. The figure is thermal cooling demand. Ac-Saas reports a preliminary steady-state estimate. For equipment selection, check a full cooling-load calculation and manufacturer performance at the design conditions.

## References

- [EnergyPlus design weather conditions](https://energyplus.net/assets/nrel_custom/pdfs/pdfs_v24.1.0/AuxiliaryPrograms.pdf#page=52)
- [EnergyPlus cooling load components](https://energyplus.readthedocs.io/en/latest/guides/engineering-reference/23.2-component-loads-summary.html)
- [Ac-Saas form validation](../src/lib/survey.ts) and [cooling calculation](../src/lib/coolingEstimate.ts)

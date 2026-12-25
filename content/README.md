# Merlon Content

## Production warning

Sample rules and thresholds are public by design and can be used to infer detection behavior. They are not production-ready controls. Replace every sample threshold, scenario, and list with values derived from the deploying institution's documented risk assessment, and keep production values confidential. The sample content exists to demonstrate the configuration format, not to provide regulatory coverage.

This directory holds Merlon's rule definition content. Following the Configuration as the Product principle, AML/CFT rules such as CDD weights and TM scenarios are expressed as JSON/YAML configuration.

## Layout

### `_sample/`

Sample rules, licensed under **Apache-2.0** ([`_sample/LICENSE`](_sample/LICENSE)). They are licensed separately so that the ownership of rules users derive from them is unambiguous (see [ADR-0003](../docs/decisions/0003-bsl-license-choice.md)).

- [`cdd_basic_weights.yaml`](_sample/cdd_basic_weights.yaml) — basic CDD risk weights
- [`cdd_weights/`](_sample/cdd_weights) — CDD weight presets for crypto-asset exchanges and funds transfer service providers
- [`tm_scenarios/`](_sample/tm_scenarios) — TM scenarios in the current v2 format
- [`tm_scenarios_v1_compat/`](_sample/tm_scenarios_v1_compat) and [`tm_structuring.json`](_sample/tm_structuring.json) — scenarios in the older formats, kept for compatibility
- [`country_risk_sample.yaml`](_sample/country_risk_sample.yaml) — country risk table
- [`screening_lists/`](_sample/screening_lists) — sanctions and PEP lists

### `schema/`

JSON Schemas that validate rule definitions.

- [`tm_scenario_v2.json`](schema/tm_scenario_v2.json) — TM scenario definition (current)
- [`cdd_weight_v1.json`](schema/cdd_weight_v1.json) — CDD weight definition
- [`country_risk_v1.json`](schema/country_risk_v1.json) — country risk table
- [`kyc_required_fields_v1.json`](schema/kyc_required_fields_v1.json) — KYC required-fields policy
- [`travel_rule_v1.json`](schema/travel_rule_v1.json) — Travel Rule policy
- [`tm_scenario_v1.json`](schema/tm_scenario_v1.json) — previous TM scenario definition. Do not use it for new scenarios. The engine still accepts it for backward compatibility, and this file is maintained until 2027-07-04 under [ADR-0006](../docs/decisions/0006-tm-scenario-v2-migration.md)

Each rule definition's `schema_version` field identifies its schema.

### Default policy files

The policies Merlon ships with:

- [`case_priority_v1.yaml`](case_priority_v1.yaml)
- [`cdd_review_policy_v1.yaml`](cdd_review_policy_v1.yaml)
- [`cdd_rule_selection_v1.yaml`](cdd_rule_selection_v1.yaml)
- [`edd_policy_v1.yaml`](edd_policy_v1.yaml)
- [`kyc_required_fields_v1.yaml`](kyc_required_fields_v1.yaml)
- [`screening_readiness_v1.yaml`](screening_readiness_v1.yaml)
- [`sla_policy_v1.yaml`](sla_policy_v1.yaml)
- [`travel_rule_v1.yaml`](travel_rule_v1.yaml)

## Writing a custom rule

1. Read the target schema under `schema/`.
2. Copy a sample from `_sample/` as a starting point.
3. Edit the identifier, `name`, conditions, weights, and so on.
4. Set `is_sample` to `false` if the format has that field.
5. Validate the file against the schema.
6. Point the engine at the file, for example with `MERLON_CDD_WEIGHTS_PATH` or `MERLON_TM_SCENARIOS_PATH`.

See [Rule Authoring](../docs/rule-authoring.md) for the full guide and [Configuration](../docs/configuration.md) for every setting.

## Language

English is canonical in comments, `name`, and `description`. Japanese display text goes in the optional `*_ja` fields where the schema defines them. Names and aliases in screening lists are matching data and stay in their original script. `make docs-check` enforces this.

## Engine configuration audit boundary

When the native Go engine loads content files directly, those files are outside the database-backed rule audit trail. Deploying organizations must control, approve, and retain the exact files they deploy. The engine records deterministic configuration digests at startup for post-hoc verification; this does not replace file access controls or change management. See [ADR-0012](../docs/decisions/0012-engine-config-file-trust-boundary.md).

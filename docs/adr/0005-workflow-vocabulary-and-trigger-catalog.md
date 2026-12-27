# 0005 Workflow vocabulary and the trigger catalog

Status: accepted.

Context: trigger types, entities and node types were plain strings on the workflow wire. The trigger list came from two endpoints (`/workflows/definition` and `/config/trigger-events`), the FE parsed one of them by hand, kept a second node type enum and translated between the two, and a new trigger could be half added without any test failing.

Decision:
- Closed sets on the workflow wire are enums in `workflow/workflow-definition.json` `$defs`: `trigger_type`, `trigger_group`, `entity`, `node_type_id`, and `condition_field` (an entity followed by a path). Every workflow schema references them; none restates a closed set as `string`. Historical run records keep `trigger.type` open because older runs carry legacy names.
- wasend-api owns the catalog data (`TriggerEvents`, `TriggerGroup`, `NodeTypeRegistry`); this repo owns the vocabulary. `WorkflowVocabularyContractTest` in wasend-api holds each enum equal to its core source in both directions.
- `GET /workflows/definition` is the only trigger catalog: `trigger_groups` in display order, and per trigger its copy, group, entities, condition fields and default entry rule. `/config/trigger-events` is removed.
- wasend-fe uses the generated unions as its ids (`WorkflowTriggerType`, `WorkflowNodeType`, `WorkflowEntity`) and keys its presentation maps by them (`Record<WorkflowTriggerType, IconName>`), so a missing glyph is a compile error. It keeps no parallel enum of the same ids.

Consequences: adding a trigger, entity or node type starts with a PR here (`wasend-api/docs/workflow/adding-a-trigger.md` lists every step and the test that catches it). Adding fields to the definition makes the deployed FE validator reject the response until the FE ships; wasend-api ships first and wasend-fe right after, and the new FE build drops its persisted config cache (`__BUILD_ID__` buster).

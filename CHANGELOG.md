# Changes

## 0.2.0 · 15 December 2026

A backward pass now calculates departure margins that preserve every later pickup on the selected route.

Mina can leave home at minute 945, fifteen minutes later than planned, and leave Hall by 970 for Later.

When no complete pickup plan is found, the most complete route visited by the search identifies covered activities and missing pickups.

Six reachable activities and one unreachable activity hit the search limit. The seventh stays unvisited and the complete route and departure limits stay empty.

Added file column mapping, row-level comparisons, redo, sortable results, static HTML reports and CLI comparisons. The original workspace schema is unchanged.

## 0.1.0 · Initial local edition

Test which combinations of siblings’ after-school activities allow the household’s available adults to make every pickup. Includes offline editing, example inputs, CLI, result exports and automated checks.

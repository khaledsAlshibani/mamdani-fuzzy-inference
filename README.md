<h1 align="center">Mamdani Fuzzy Inference</h1>

<p align="center">
A Mamdani-style fuzzy inference system developed for the Principles of Artificial Intelligence course. Given node speed (m/hr) and battery capacity (mAh), it normalizes both inputs, evaluates fuzzy IF–THEN rules with max–min inference, aggregates the clipped output sets, and computes the centroid risk score in the browser with a complete step-by-step trace. Both the inference engine and interface are written in TypeScript without external runtime dependencies.
</p>

![Mamdani Fuzzy Inference interface showing inputs 200 m/hr and 500 mAh, normalized centroid score 0.3204, and the aggregated risk curve](docs/screenshots/hero.png)

## Getting started

Install Node.js 24 or later, then run these commands from the project directory.

```sh
npm test
npm run dev
```

Open the local URL printed in the terminal (by default `http://127.0.0.1:4173`).

Run `npm test` to verify the inference engine, worked example, and knowledge base integrity. Run `npm run build` to strip TypeScript types and emit the browser-ready bundle in `dist/`, or `npm run preview` to serve an existing `dist/` build.

## How it works

Every evaluation runs the same Mamdani fuzzy inference pipeline over the two crisp inputs (`speed` in `0–1,000 m/hr` and `capacity` in `0–1,000 mAh`):

1. **Normalize:** divide both inputs by `1,000` so they lie on the unit interval `[0, 1]`.
2. **Fuzzify:** evaluate membership degrees in `low`, `medium`, and `high` for both normalized inputs.
3. **Evaluate rules (min):** compute each rule's firing strength as `min(speedDegree, capacityDegree)`.
4. **Aggregate (max):** take the maximum firing strength per output class (`low`, `normal`, `high`), clip each output curve at its cap, and combine them by pointwise `max`.
5. **Defuzzify (centroid):** integrate the aggregated envelope over 10,000 midpoint slices on `[0, 1]` to obtain the center of area and its scaled equivalent on `0–100`.

- **Fuzzification** maps crisp engineering units into overlapping linguistic degrees without hard thresholds.
- **Min–max inference and centroid defuzzification** turn the active rule degrees into a single smooth numerical risk index.

## Example

Suppose you evaluate the worked example from the lecture slide with **speed = 200 m/hr** and **battery capacity = 500 mAh**, scaled by **1,000**.

### 1. Normalize and fuzzify inputs

Enter `200` for speed and `500` for battery capacity, then select **Calculate risk**. Normalization divides both values by `1,000`, and fuzzification computes their triangular membership degrees.

```text
speed    = 200 / 1000 = 0.20  ->  low: 0.60, medium: 0.40, high: 0.00
capacity = 500 / 1000 = 0.50  ->  low: 0.00, medium: 1.00, high: 0.00
```

### 2. Evaluate matching rules and aggregate outputs

Of the nine rules in the knowledge base, only `R02` and `R05` have nonzero firing strength because `capacity` has membership `0.00` in both `low` and `high`.

```text
R02
IF speed = low AND capacity = medium
THEN risk = low  (min(0.60, 1.00) = 0.60)

R05
IF speed = medium AND capacity = medium
THEN risk = normal  (min(0.40, 1.00) = 0.40)
```

Aggregating the consequent classes produces the three clipping levels used to form the output membership envelope:

```text
output.low    = 0.60
output.normal = 0.40
output.high   = 0.00
```

### Result

![Worked example details showing fuzzification degrees and output clipping levels](docs/screenshots/worked-example-details.png)

Integrating the clipped envelope yields a normalized centroid risk score of **0.3204 / 1** (`32.04 / 100` on the original scale).

The result view displays the aggregated membership curve with the centroid marker, per-input fuzzification degrees, the active rule explanations (`R02` and `R05`), and a toggle to inspect the seven rules that fired with `0.00` strength. Select **Use slide values** at any time to reset the inputs to `200` and `500`.

## Membership functions and rules

The knowledge base in [src/knowledge-base/](src/knowledge-base/) defines two normalized inputs, three triangular/shoulder sets per input, three output risk sets, and all nine combinations of speed and capacity.

Because the supplied lecture slide specifies **200 m/hr**, **500 mAh**, scaling by **1,000**, and an unlabelled sketch of three output curves (`low`, `normal`, `high`), the exact breakpoints and complete rule table below are explicit illustrative assumptions rather than instructor-confirmed parameters. Expand a section below to inspect the curves.

<details>
<summary><b>Input membership functions (normalized speed and battery capacity on [0, 1])</b></summary>

Both `speed` and `capacity` use identical triangular membership functions on `[0, 1]`:

- `low(x) = clamp(1 - 2x, 0, 1)` — `1.00` at `0.00`, falling linearly to `0.00` at `0.50`
- `medium(x) = clamp(1 - |2x - 1|, 0, 1)` — rises linearly from `0.00` at `0.00` to `1.00` at `0.50`, then falls to `0.00` at `1.00`
- `high(x) = clamp(2x - 1, 0, 1)` — `0.00` up to `0.50`, rising linearly to `1.00` at `1.00`

</details>

<details>
<summary><b>Output membership functions (normalized risk z on [0, 1])</b></summary>

The three risk sets on `[0, 1]` are defined as piecewise-linear shoulder and trapezoid curves in [src/knowledge-base/model.json](src/knowledge-base/model.json):

- `low(z)` — `1.00` from `0.00` to `0.22`, then falls linearly to `0.00` at `0.38`
- `normal(z)` — trapezoid with corners `(0.26, 0.45, 0.56, 0.75)`
- `high(z)` — `0.00` up to `0.63`, rising linearly to `1.00` at `0.79` and staying `1.00` through `1.00`

</details>

## Inference rules

The engine evaluates 9 fuzzy rules covering all `(speed, capacity)` linguistic combinations. Each row lists the antecedents, consequent risk class, and explanation shown in the trace UI.

| Rule | IF | THEN | Explanation |
| --- | --- | --- | --- |
| R01 | `speed = low AND capacity = low` | `risk = normal` | Low speed keeps movement manageable, while low battery capacity raises risk to normal. |
| R02 | `speed = low AND capacity = medium` | `risk = low` | Low speed paired with medium battery capacity keeps overall operating risk low. |
| R03 | `speed = low AND capacity = high` | `risk = low` | Low speed and ample battery capacity give the safest operating margin. |
| R04 | `speed = medium AND capacity = low` | `risk = high` | Medium speed combined with low battery reserve increases risk to high. |
| R05 | `speed = medium AND capacity = medium` | `risk = normal` | Medium speed and medium battery capacity balance out to normal risk. |
| R06 | `speed = medium AND capacity = high` | `risk = low` | High battery capacity offsets medium speed, keeping risk low. |
| R07 | `speed = high AND capacity = low` | `risk = high` | High speed with low battery capacity places the node in the highest-risk state. |
| R08 | `speed = high AND capacity = medium` | `risk = high` | High speed outweighs a medium battery reserve, yielding high risk. |
| R09 | `speed = high AND capacity = high` | `risk = normal` | High battery capacity moderates high speed down to normal risk. |

## Limitations

The calculated score is a deterministic model-defined risk index over the illustrative membership curves and nine rules in [src/knowledge-base/](src/knowledge-base/), not a calibrated real-world probability or safety guarantee.

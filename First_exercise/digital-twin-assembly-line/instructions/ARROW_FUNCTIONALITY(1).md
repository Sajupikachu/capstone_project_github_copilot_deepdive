# Making the Recommendation Arrows Functional

Each `→` arrow on a recommendation card scrolls the page to the matching
station node in the assembly-line track and briefly highlights it so the
engineer knows exactly which station to look at.

---

## How it works

1. Each station node in `AssemblyLineVisualization` gets an `id` attribute
   derived from its station ID (`line-node-{stationId}`).
2. Clicking the `→` arrow in `RecommendationPanel` calls `scrollIntoView()`
   on that element and adds a CSS highlight class for 1.5 s.
3. For line-level recommendations (no `stationId`) the arrow scrolls to the
   bottleneck node instead.

---

## Step 1 — Add `id` attributes to station nodes

In `src/components/AssemblyLineVisualization.tsx`, add an `id` to the
`<article>` element inside the map:

```tsx
// Before
<article className={`line-node node-${status}`}>

// After
<article
  id={`line-node-${station.id}`}
  className={`line-node node-${status}`}
>
```

---

## Step 2 — Add the highlight CSS

In `src/App.css` (or your component stylesheet), add:

```css
@keyframes node-pulse {
  0%   { box-shadow: 0 0 0 0   rgba(117, 184, 137, 0.7); }
  50%  { box-shadow: 0 0 0 8px rgba(117, 184, 137, 0.3); }
  100% { box-shadow: 0 0 0 0   rgba(117, 184, 137, 0); }
}

.line-node.node-highlighted {
  outline: 2px solid #75b889;
  outline-offset: 3px;
  animation: node-pulse 1.5s ease-out forwards;
}
```

---

## Step 3 — Add the scroll helper to `RecommendationPanel`

Replace `RecommendationPanel.tsx` with the version below. The only additions
are the `onStationFocus` prop and the `onClick` wired to the arrow button:

```tsx
import { AlertTriangle, ArrowRight, Info, Wrench } from 'lucide-react'
import type { AssemblyLine, Recommendation } from '../models/domain'

interface RecommendationPanelProps {
  line: AssemblyLine
  recommendations: Recommendation[]
  onStationFocus: (stationId: string | undefined) => void  // ← new
}

const icons = { high: AlertTriangle, medium: Wrench, low: Info }

function RecommendationPanel({
  line,
  recommendations,
  onStationFocus,                                          // ← new
}: RecommendationPanelProps) {
  return (
    <section
      className="recommendation-panel"
      aria-labelledby="recommendations-heading"
    >
      <div className="subsection-heading">
        <div>
          <h3 id="recommendations-heading">Recommended actions</h3>
          <span className="subsection-copy">
            Rule-based improvement opportunities
          </span>
        </div>
        <span>{recommendations.length} found</span>
      </div>
      {recommendations.length === 0 ? (
        <div className="recommendation-empty">
          <Info size={16} />
          <span>No improvement signal detected for this scenario.</span>
        </div>
      ) : (
        <div className="recommendation-list">
          {recommendations.slice(0, 3).map((recommendation) => {
            const Icon = icons[recommendation.priority]
            const stationName = line.stations.find(
              (station) => station.id === recommendation.stationId,
            )?.name
            return (
              <article
                className={`recommendation recommendation-${recommendation.priority}`}
                key={`${recommendation.title}-${recommendation.stationId ?? 'line'}`}
              >
                <div className="recommendation-icon">
                  <Icon size={16} />
                </div>
                <div className="recommendation-body">
                  <div className="recommendation-meta">
                    <span>{recommendation.priority} priority</span>
                    {stationName && <span>{stationName}</span>}
                  </div>
                  <h4>{recommendation.title}</h4>
                  <p>{recommendation.reason}</p>
                  {recommendation.estimatedImpactUnits !== undefined && (
                    <small>
                      Modeled opportunity:{' '}
                      {recommendation.estimatedImpactUnits.toFixed(1)} units /
                      shift
                    </small>
                  )}
                </div>

                {/* ↓ was a plain icon, now a button that triggers scroll */}
                <button
                  type="button"
                  className="recommendation-arrow-btn"
                  aria-label={`Go to ${stationName ?? 'bottleneck'} station`}
                  onClick={() => onStationFocus(recommendation.stationId)}
                >
                  <ArrowRight className="recommendation-arrow" size={16} />
                </button>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default RecommendationPanel
```

---

## Step 4 — Implement `handleStationFocus` in `App.tsx`

Add this function inside the `App` component body, then pass it down:

```ts
/**
 * Scrolls the assembly-line track to the station node that matches the given
 * stationId and briefly highlights it. Falls back to the first bottleneck
 * node when stationId is undefined (line-level recommendations).
 */
const handleStationFocus = (stationId: string | undefined) => {
  const targetId = stationId
    ?? result?.bottleneckStationIds?.[0]

  if (!targetId) return

  const node = document.getElementById(`line-node-${targetId}`)
  if (!node) return

  node.scrollIntoView({ behavior: 'smooth', block: 'center' })
  node.classList.add('node-highlighted')
  setTimeout(() => node.classList.remove('node-highlighted'), 1500)
}
```

Then pass it to `RecommendationPanel` in the JSX:

```tsx
// Before
<RecommendationPanel
  line={line}
  recommendations={result.recommendations}
/>

// After
<RecommendationPanel
  line={line}
  recommendations={result.recommendations}
  onStationFocus={handleStationFocus}
/>
```

---

## Step 5 — Style the arrow button

Add to your stylesheet so the button looks identical to the current plain icon:

```css
.recommendation-arrow-btn {
  all: unset;
  display: flex;
  align-items: center;
  cursor: pointer;
  color: inherit;
  opacity: 0.6;
  transition: opacity 0.15s ease, transform 0.15s ease;
  flex-shrink: 0;
}

.recommendation-arrow-btn:hover {
  opacity: 1;
  transform: translateX(3px);
}

.recommendation-arrow-btn:focus-visible {
  outline: 2px solid #75b889;
  outline-offset: 3px;
  border-radius: 3px;
}
```

---

## Result

| User action | What happens |
|---|---|
| Click `→` on "Reduce Inspection cycle time" | Page scrolls to the Inspection node, green pulse rings it for 1.5 s |
| Click `→` on "Review batch-size rounding" (no stationId) | Scrolls to the first bottleneck node instead |
| Keyboard: Tab to arrow, press Enter | Same scroll + highlight, fully accessible |
| Hover the arrow | It nudges 3 px to the right as a micro-interaction hint |

---

## Files changed summary

| File | Change |
|---|---|
| `AssemblyLineVisualization.tsx` | Add `id={line-node-{stationId}}` to each `<article>` |
| `RecommendationPanel.tsx` | Add `onStationFocus` prop; wrap `ArrowRight` in a `<button>` |
| `App.tsx` | Add `handleStationFocus()`; pass it to `RecommendationPanel` |
| `App.css` | Add `node-pulse` keyframe + `.node-highlighted` + button styles |

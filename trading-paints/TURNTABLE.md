# HLRN interactive paint viewer
The viewer uses verified public Trading Paints photos when no authored turntable sequence is available. The scheduled gallery refresh adds photo angles for new/previously unscanned entries in small batches. Ordinary photos are not represented as a 360° sequence.

For a genuine rotation, capture 24–36 equally spaced screenshots (36 frames at 10° is ideal) of the same paint, camera height/distance, lighting and background, starting front three-quarter and rotating in one direction. Avoid text overlays and do not duplicate the first frame at the end. Save compressed, consistently sized JPGs/WebPs in `trading-paints/turntables/<paint-id>/`.

Add the ordered array to `trading-paints/turntables.json`, keyed by Trading Paints paint ID. Example structure (replace placeholder with actual files and provide at least 12 distinct frames):

```json
{
  "1270617": [
    "/trading-paints/turntables/1270617/001.webp",
    "/trading-paints/turntables/1270617/002.webp"
  ]
}
```

Only 12 or more distinct explicitly ordered image URLs are eligible for turntable mode. Otherwise the viewer uses the published photo angles and explains that a 360° sequence is not available. The viewer does not generate or guess unseen liveries. Zoom up to 400%, use Shift+drag or vertical drag when zoomed to pan, or pinch and move on touch. Arrow keys switch views, +/− zoom and 0 resets.

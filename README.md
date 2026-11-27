# OBR verification alluvial

Interactive alluvial diagram: unit tests, execution media, test cases, nodes, L3/L2 requirements, and trace links.

## Run locally

Open `index.html` in a browser, or from this folder:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080/`.

## Files

| File | Purpose |
|------|---------|
| `index.html` | Page and styles |
| `alluvial.js` | Layout, focus, hover |
| `data.js` | `ALLUVIAL` columns and links |

Edit `data.js` for diagram content; layout tuning in `data.js` `options` or `alluvial.js` defaults.
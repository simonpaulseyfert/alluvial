// alluvial.js: layout, crossing minimization and rendering engine.
// Reads the global ALLUVIAL object from data.js. Exposes window.AlluvialRender.render(data, overrides).
//
// Links may skip columns. A link spanning several columns is split into segments between
// neighboring columns by inserting invisible "dummy" items (standard layered-graph technique).
// Dummies take part in crossing minimization but are not drawn; the link is drawn as one path.
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  const DEFAULTS = {
    optimize: true,
    passes: 8,
    nodeWidth: 170,
    nodeHeight: 30,
    nodeGap: 21,
    dummyHeight: 2,
    dummyGap: 4,
    columnGap: 150,
    padX: 24,
    padTop: 20,
    padBottom: 24,
    scrollSlack: 1000,
    // Brand palette: chromatic colors first, then extras, then grays.
    palette: ["#19d3c5", "#f0df00", "#fa525b",
              "#f08a3a", "#2c4a6e", "#7b5ea7", "#0e8a7a",
              "#53555a", "#757679", "#313335"],
    colors: {
      text: "#313335",
      textOnDark: "#ffffff"
    }
  };

  // Pick black or white label text depending on the fill's brightness.
  function labelColor(hex, o) {
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.6 ? o.colors.text : o.colors.textOnDark;
  }

  function svgEl(tag, attrs, parent) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  }

  let labelMeasureCtx;
  function measureNodeLabel(text) {
    if (!labelMeasureCtx) {
      labelMeasureCtx = document.createElement("canvas").getContext("2d");
      labelMeasureCtx.font = "12px system-ui, sans-serif";
    }
    return labelMeasureCtx.measureText(text).width;
  }

  /** Column box label: truncate with "..." when wider than the node. */
  function nodeLabelEllipsis(text, maxWidth) {
    const suffix = "...";
    if (measureNodeLabel(text) <= maxWidth) return text;
    let end = text.length;
    while (end > 0 && measureNodeLabel(text.slice(0, end) + suffix) > maxWidth) end--;
    return end > 0 ? text.slice(0, end) + suffix : suffix;
  }

  // ---------------------------------------------------------------- model
  // An item is either a plain id string, or an object:
  //   { id: "C1", label: "Shown name", text: "longer description", coverage: "full"|"partial"|"none"|"auto" }
  // id must be unique across the diagram (links use it). label defaults to id. text is optional.
  // coverage overrides auto from TC links (req/parent columns); omit or "auto" to derive from links.
  // For parent (L2) requirements, coverage also rolls up from child L3 (req) links when no override is set.
  function computeTcCoverage(data, itemCol, tcColIdx) {
    const overrides = new Map();
    const tcLinks = new Map();
    const parentChildren = new Map();
    const reqColIdx = data.columns.findIndex(c => c.id === "req");
    const parentColIdx = data.columns.findIndex(c => c.id === "parent");
    data.columns.forEach(c => c.items.forEach(it => {
      if (typeof it !== "object" || it.coverage == null) return;
      overrides.set(it.id, it.coverage);
    }));
    if (tcColIdx == null || tcColIdx < 0) {
      return { itemCoverage: new Map(), itemTcCount: new Map() };
    }
    data.links.forEach(l => {
      const fc = itemCol.get(l.from);
      const tc = itemCol.get(l.to);
      if (fc === tcColIdx || tc === tcColIdx) {
        const req = fc === tcColIdx ? l.to : l.from;
        if (!tcLinks.has(req)) tcLinks.set(req, []);
        tcLinks.get(req).push(l);
      }
      if (reqColIdx >= 0 && parentColIdx >= 0) {
        if (fc === reqColIdx && tc === parentColIdx) {
          if (!parentChildren.has(l.to)) parentChildren.set(l.to, []);
          parentChildren.get(l.to).push(l.from);
        } else if (fc === parentColIdx && tc === reqColIdx) {
          if (!parentChildren.has(l.from)) parentChildren.set(l.from, []);
          parentChildren.get(l.from).push(l.to);
        }
      }
    });
    function fromTcLinks(links) {
      if (!links.length) return undefined;
      let anyFull = false;
      for (const l of links) {
        if (l.verify === "full") anyFull = true;
      }
      return anyFull ? "full" : "partial";
    }
    const itemCoverage = new Map();
    // Pass 1: L3 (req) coverage from direct TC links or explicit overrides
    const reqCol = data.columns[reqColIdx];
    if (reqCol) {
      reqCol.items.forEach(it => {
        const id = typeof it === "string" ? it : it.id;
        const ov = overrides.get(id);
        if (ov === "full" || ov === "partial" || ov === "none") {
          itemCoverage.set(id, ov);
          return;
        }
        const auto = fromTcLinks(tcLinks.get(id) || []);
        if (auto) itemCoverage.set(id, auto);
      });
    }
    // Pass 2: L2 (parent) coverage from direct TC links rolled up with child L3 coverage
    const parentCol = data.columns[parentColIdx];
    if (parentCol) {
      parentCol.items.forEach(it => {
        const id = typeof it === "string" ? it : it.id;
        const ov = overrides.get(id);
        if (ov === "full" || ov === "partial" || ov === "none") {
          itemCoverage.set(id, ov);
          return;
        }
        const direct = fromTcLinks(tcLinks.get(id) || []);
        if (direct === "full") {
          itemCoverage.set(id, "full");
          return;
        }
        const children = parentChildren.get(id) || [];
        if (children.length > 0) {
          const allFull = children.every(cid => itemCoverage.get(cid) === "full");
          if (allFull) {
            itemCoverage.set(id, "full");
            return;
          }
          const anyCovered = children.some(cid => {
            const c = itemCoverage.get(cid);
            return c === "full" || c === "partial";
          });
          if (anyCovered || direct === "partial") {
            itemCoverage.set(id, "partial");
            return;
          }
        }
        if (direct) itemCoverage.set(id, direct);
      });
    }

    const itemTcCount = new Map();
    if (reqCol) {
      reqCol.items.forEach(it => {
        const id = typeof it === "string" ? it : it.id;
        itemTcCount.set(id, (tcLinks.get(id) || []).length);
      });
    }
    if (parentCol) {
      parentCol.items.forEach(it => {
        const id = typeof it === "string" ? it : it.id;
        itemTcCount.set(id, (tcLinks.get(id) || []).length);
      });
    }

    return { itemCoverage, itemTcCount };
  }

  function coverageLabel(cov, tcCount) {
    if (cov === "full") {
      let s = " \u2713";
      if (tcCount > 0) s += " - " + tcCount;
      return s;
    }
    if (cov === "partial") {
      let s = " (\u2713)";
      if (tcCount > 0) s += " - " + tcCount;
      return s;
    }
    return "";
  }

  function buildModel(data, coverageSource) {
    const covData = coverageSource || data;
    const covItemCol = new Map();
    covData.columns.forEach((c, ci) => c.items.forEach(it => {
      const id = typeof it === "string" ? it : it.id;
      covItemCol.set(id, ci);
    }));
    const tcColIdxCov = covData.columns.findIndex(c => c.id === "tc");
    const { itemCoverage, itemTcCount } = computeTcCoverage(covData, covItemCol, tcColIdxCov);

    const itemText = new Map();
    const itemLabel = new Map();
    const itemTable = new Map();
    const columns = data.columns.map((c, ci) => ({
      id: c.id || "c" + ci,
      label: c.label || "Column " + (ci + 1),
      fixed: !!c.fixed,
      order: c.items.map(item => {
        if (typeof item === "string") return item;
        if (item.text) itemText.set(item.id, item.text);
        if (item.label) itemLabel.set(item.id, item.label);
        if (item.table) itemTable.set(item.id, item.table);
        return item.id;
      })
    }));

    const itemCol = new Map();
    columns.forEach((col, ci) => col.order.forEach(id => {
      if (itemCol.has(id)) throw new Error('Item id "' + id + '" appears in more than one column');
      itemCol.set(id, ci);
    }));

    const colIndexById = new Map(data.columns.map((c, i) => [c.id, i]));
    const unitCol = colIndexById.get("unit");
    const tcCol = colIndexById.get("tc");
    const tcColIdx = tcCol !== undefined ? tcCol : -1;

    const tcViaMedUnit = new Set();
    if (tcCol !== undefined) {
      data.links.forEach(l => {
        if (l.to === "med-unit" && itemCol.get(l.from) === tcCol) tcViaMedUnit.add(l.from);
        if (l.from === "med-unit" && itemCol.get(l.to) === tcCol) tcViaMedUnit.add(l.to);
      });
    }

    const dummies = new Set();
    const links = [];      // one entry per drawn link: chain = [left, dummies..., right]
    const segments = [];   // one entry per segment between adjacent columns

    data.links.forEach((l, li) => {
      const a = itemCol.get(l.from), b = itemCol.get(l.to);
      if (a === undefined || b === undefined) { console.warn("Unknown item in link, skipped:", l); return; }
      if (a === b) { console.warn("Link within one column, skipped:", l); return; }

      const leftIsFrom = a < b;
      const lo = leftIsFrom ? l.from : l.to;
      const hi = leftIsFrom ? l.to : l.from;
      const c0 = Math.min(a, b), c1 = Math.max(a, b);

      const tcEnd = a === tcCol ? l.from : b === tcCol ? l.to : null;
      const utEnd = a === unitCol ? l.from : b === unitCol ? l.to : null;
      if (tcEnd && utEnd && tcViaMedUnit.has(tcEnd)) return;

      const chain = [lo];
      for (let c = c0 + 1; c < c1; c++) {
        const id = "~" + li + "_" + c;   // dummy id, cannot clash with data ids
        dummies.add(id);
        columns[c].order.push(id);
        chain.push(id);
      }
      chain.push(hi);

      for (let i = 0; i + 1 < chain.length; i++) {
        segments.push({ left: chain[i], right: chain[i + 1], lc: c0 + i });
      }
      links.push({ from: l.from, to: l.to, chain: chain, verify: l.verify });
    });

    return { columns, links, segments, dummies, itemText, itemLabel, itemTable, itemCoverage, itemTcCount };
  }

  function columnStackHeight(order, dummies, o) {
    if (!order.length) return 0;
    let h = 0;
    for (let k = 0; k < order.length; k++) {
      h += dummies.has(order[k]) ? o.dummyHeight : o.nodeHeight;
      if (k + 1 < order.length) {
        const tight = dummies.has(order[k]) || dummies.has(order[k + 1]);
        h += tight ? o.dummyGap : o.nodeGap;
      }
    }
    return h;
  }

  function centerChartScroll(scrollBody, slack, svgHeight, svgWidth, headerWrap) {
    const apply = () => {
      const ch = scrollBody.clientHeight;
      const cw = scrollBody.clientWidth;
      if (!ch) return false;
      const top = slack + svgHeight / 2 - ch / 2;
      const maxTop = Math.max(0, scrollBody.scrollHeight - ch);
      scrollBody.scrollTop = Math.max(0, Math.min(top, maxTop));
      if (scrollBody.scrollWidth > cw + 1) {
        const left = svgWidth / 2 - cw / 2;
        const maxLeft = Math.max(0, scrollBody.scrollWidth - cw);
        scrollBody.scrollLeft = Math.max(0, Math.min(left, maxLeft));
      }
      if (headerWrap) headerWrap.scrollLeft = scrollBody.scrollLeft;
      return true;
    };
    if (!apply()) requestAnimationFrame(apply);
  }

  function restoreChartScroll(scrollBody, headerWrap, saved) {
    if (!saved) return;
    const apply = () => {
      const ch = scrollBody.clientHeight;
      if (!ch) return false;
      const maxTop = Math.max(0, scrollBody.scrollHeight - ch);
      scrollBody.scrollTop = Math.max(0, Math.min(saved.top, maxTop));
      const cw = scrollBody.clientWidth;
      if (scrollBody.scrollWidth > cw + 1) {
        const maxLeft = Math.max(0, scrollBody.scrollWidth - cw);
        scrollBody.scrollLeft = Math.max(0, Math.min(saved.left, maxLeft));
      } else {
        scrollBody.scrollLeft = saved.left;
      }
      if (headerWrap) headerWrap.scrollLeft = scrollBody.scrollLeft;
      return true;
    };
    if (!apply()) requestAnimationFrame(apply);
  }

  function assignColumnBoxes(col, y0, x, color, model, o, box) {
    let y = y0;
    for (let k = 0; k < col.order.length; k++) {
      const id = col.order[k];
      const nh = model.dummies.has(id) ? o.dummyHeight : o.nodeHeight;
      box.set(id, { x, y, h: nh, color });
      if (k + 1 < col.order.length) {
        const tight = model.dummies.has(id) || model.dummies.has(col.order[k + 1]);
        y += nh + (tight ? o.dummyGap : o.nodeGap);
      }
    }
  }

  // pl[ci] = segments between column ci and ci+1
  function pairLinks(model) {
    const pl = model.columns.slice(0, -1).map(() => []);
    model.segments.forEach(s => pl[s.lc].push(s));
    return pl;
  }

  function positionMap(col) {
    const m = new Map();
    col.order.forEach((id, i) => m.set(id, i));
    return m;
  }

  // number of crossings between column ci and ci+1
  function crossingsPair(model, pl, ci) {
    const lp = positionMap(model.columns[ci]);
    const rp = positionMap(model.columns[ci + 1]);
    const e = pl[ci].map(s => [lp.get(s.left), rp.get(s.right)]);
    let c = 0;
    for (let i = 0; i < e.length; i++) {
      for (let j = i + 1; j < e.length; j++) {
        if ((e[i][0] - e[j][0]) * (e[i][1] - e[j][1]) < 0) c++;
      }
    }
    return c;
  }

  function totalCrossings(model, pl) {
    let t = 0;
    for (let c = 0; c < model.columns.length - 1; c++) t += crossingsPair(model, pl, c);
    return t;
  }

  // ------------------------------------------------- crossing minimization
  // Barycenter sweep. Free columns are sorted by barycenter. Fixed columns keep the
  // order of their real items; dummy items are slotted in at their barycenter.
  function sweep(model, pl, forward) {
    const cols = model.columns, n = cols.length;
    const indices = [];
    if (forward) for (let ci = 1; ci < n; ci++) indices.push(ci);
    else for (let ci = n - 2; ci >= 0; ci--) indices.push(ci);

    for (const ci of indices) {
      const col = cols[ci];
      const refCi = forward ? ci - 1 : ci + 1;
      const refPos = positionMap(cols[refCi]);
      const pairIdx = forward ? refCi : ci;
      const cur = positionMap(col);

      const acc = new Map();
      for (const s of pl[pairIdx]) {
        const mine = forward ? s.right : s.left;
        const other = forward ? s.left : s.right;
        if (!acc.has(mine)) acc.set(mine, []);
        acc.get(mine).push(refPos.get(other));
      }
      const bary = id => acc.has(id)
        ? acc.get(id).reduce((a, b) => a + b, 0) / acc.get(id).length
        : null;

      if (!col.fixed) {
        const key = id => { const b = bary(id); return b === null ? cur.get(id) : b; };
        col.order = col.order.slice().sort((a, b) => (key(a) - key(b)) || (cur.get(a) - cur.get(b)));
        continue;
      }

      // fixed column: real items keep their relative order, dummies are merged in
      const reals = col.order.filter(id => !model.dummies.has(id));
      const dums = col.order
        .filter(id => model.dummies.has(id))
        .sort((a, b) => bary(a) - bary(b));

      // monotone target value per real item (items without neighbors inherit the previous one)
      let last = -Infinity;
      const realKey = reals.map(id => {
        const b = bary(id);
        if (b !== null && b > last) last = b;
        return last;
      });

      const out = [];
      let di = 0;
      reals.forEach((id, i) => {
        while (di < dums.length && bary(dums[di]) < realKey[i]) out.push(dums[di++]);
        out.push(id);
      });
      while (di < dums.length) out.push(dums[di++]);
      col.order = out;
    }
  }

  // Local refinement: swap neighbors inside free columns while it reduces crossings.
  function refine(model, pl) {
    const n = model.columns.length;
    const pairCost = ci => {
      let c = 0;
      if (ci - 1 >= 0) c += crossingsPair(model, pl, ci - 1);
      if (ci <= n - 2) c += crossingsPair(model, pl, ci);
      return c;
    };
    let improved = true, guard = 0;
    while (improved && guard++ < 20) {
      improved = false;
      model.columns.forEach((col, ci) => {
        if (col.fixed) return;
        for (let i = 0; i + 1 < col.order.length; i++) {
          const before = pairCost(ci);
          const tmp = col.order[i];
          col.order[i] = col.order[i + 1];
          col.order[i + 1] = tmp;
          if (pairCost(ci) < before) {
            improved = true;
          } else {
            col.order[i + 1] = col.order[i];
            col.order[i] = tmp;
          }
        }
      });
    }
  }

  function optimize(model, passes) {
    const pl = pairLinks(model);
    let best = totalCrossings(model, pl);
    let bestOrders = model.columns.map(c => c.order.slice());

    for (let p = 0; p < passes && best > 0; p++) {
      sweep(model, pl, true);
      sweep(model, pl, false);
      const t = totalCrossings(model, pl);
      if (t < best) {
        best = t;
        bestOrders = model.columns.map(c => c.order.slice());
      }
    }
    model.columns.forEach((c, i) => { c.order = bestOrders[i]; });
    refine(model, pl);
    return totalCrossings(model, pl);
  }

  // ------------------------------------------------------------- rendering
  // ------------------------------------------------------------ focus view
  function linkedTcsForItem(data, endpointId) {
    const itemId = it => (typeof it === "string" ? it : it.id);
    const colOf = new Map();
    const tcColIdx = data.columns.findIndex(c => c.id === "tc");
    data.columns.forEach((c, ci) => c.items.forEach(it => colOf.set(itemId(it), ci)));
    const tcs = new Set();
    if (tcColIdx < 0) return tcs;
    data.links.forEach(l => {
      if (l.from === endpointId && colOf.get(l.to) === tcColIdx) tcs.add(l.to);
      if (l.to === endpointId && colOf.get(l.from) === tcColIdx) tcs.add(l.from);
    });
    return tcs;
  }

  const MEDIUM_UNIT_OTHER = new Set(["med-radxa", "med-docker"]);

  function focusViaLinkedTcs(data, id, opts) {
    const {
      includeMedUnitInKeep = false,
      linkSelectedToMedUnit = false,
      medUnitShowAllTests = false
    } = opts || {};
    const itemId = it => (typeof it === "string" ? it : it.id);
    const colOf = new Map();
    const reqCol = data.columns.findIndex(c => c.id === "req");
    const unitColIdx = data.columns.findIndex(c => c.id === "unit");
    data.columns.forEach((c, ci) => c.items.forEach(it => colOf.set(itemId(it), ci)));

    const adj = new Map();
    const add = (a, b) => { if (!adj.has(a)) adj.set(a, []); adj.get(a).push(b); };
    data.links.forEach(l => { add(l.from, l.to); add(l.to, l.from); });

    const keep = new Set([id]);
    if (includeMedUnitInKeep) keep.add("med-unit");

    linkedTcsForItem(data, id).forEach(tc => {
      keep.add(tc);
      (adj.get(tc) || []).forEach(v => {
        if (medUnitShowAllTests && MEDIUM_UNIT_OTHER.has(v)) return;
        keep.add(v);
      });
    });
    for (const u of keep) {
      if (colOf.get(u) !== reqCol) continue;
      (adj.get(u) || []).forEach(v => {
        if (colOf.get(v) > colOf.get(u)) keep.add(v);
      });
    }

    if (medUnitShowAllTests && unitColIdx >= 0) {
      data.columns[unitColIdx].items.forEach(it => keep.add(itemId(it)));
    }

    const hasLink = (links, from, to) => links.some(l =>
      (l.from === from && l.to === to) || (l.from === to && l.to === from));
    let links = data.links.slice();
    if (linkSelectedToMedUnit && !hasLink(links, id, "med-unit")) {
      links.push({ from: id, to: "med-unit" });
    }
    if (medUnitShowAllTests && unitColIdx >= 0) {
      data.columns[unitColIdx].items.forEach(it => {
        const uid = itemId(it);
        if (!hasLink(links, uid, "med-unit")) links.push({ from: uid, to: "med-unit" });
      });
    }

    const columns = data.columns.map(c => c.focus
      ? Object.assign({}, c, { items: c.items.filter(it => keep.has(itemId(it))) })
      : c);
    const present = new Set();
    columns.forEach(c => c.items.forEach(it => present.add(itemId(it))));
    if (medUnitShowAllTests) {
      links = links.filter(l =>
        !MEDIUM_UNIT_OTHER.has(l.from) && !MEDIUM_UNIT_OTHER.has(l.to));
    }
    const out = {
      columns: columns,
      links: links.filter(l => present.has(l.from) && present.has(l.to)),
      focusTest: true
    };
    if (medUnitShowAllTests) out.focusMedUnit = true;
    return Object.assign({}, data, out);
  }

  function allowedReqIdsForSelection(data, selectedId, colOf, reqCol, parentCol) {
    const allowed = new Set([selectedId]);
    const selCol = colOf.get(selectedId);
    if (selCol === parentCol) {
      data.links.forEach(l => {
        if (l.to === selectedId && colOf.get(l.from) === reqCol) allowed.add(l.from);
        if (l.from === selectedId && colOf.get(l.to) === reqCol) allowed.add(l.to);
      });
    } else if (selCol === reqCol) {
      data.links.forEach(l => {
        if (l.from === selectedId && colOf.get(l.to) === parentCol) allowed.add(l.to);
        if (l.to === selectedId && colOf.get(l.from) === parentCol) allowed.add(l.from);
      });
    }
    return allowed;
  }

  function keepTcReqRequirementLink(l, colOf, tcCol, reqCol, parentCol, allowedReq) {
    if (tcCol < 0) return true;
    const fromTc = colOf.get(l.from) === tcCol;
    const toTc = colOf.get(l.to) === tcCol;
    if (!fromTc && !toTc) return true;
    const other = fromTc ? l.to : l.from;
    const oc = colOf.get(other);
    if (oc !== reqCol && oc !== parentCol) return true;
    return allowedReq.has(other);
  }

  function focusData(data, id) {
    const itemId = it => (typeof it === "string" ? it : it.id);
    const colOf = new Map();
    const nodeCol = data.columns.findIndex(c => c.id === "node");
    const reqCol = data.columns.findIndex(c => c.id === "req");
    const parentCol = data.columns.findIndex(c => c.id === "parent");
    const tcCol = data.columns.findIndex(c => c.id === "tc");
    const unitColIdx = data.columns.findIndex(c => c.id === "unit");
    const medColIdx = data.columns.findIndex(c => c.id === "medium");
    data.columns.forEach((c, ci) => c.items.forEach(it => colOf.set(itemId(it), ci)));

    const adj = new Map();
    const add = (a, b) => { if (!adj.has(a)) adj.set(a, []); adj.get(a).push(b); };
    data.links.forEach(l => { add(l.from, l.to); add(l.to, l.from); });

    if (unitColIdx >= 0 && colOf.get(id) === unitColIdx) {
      return focusViaLinkedTcs(data, id, {
        includeMedUnitInKeep: true,
        linkSelectedToMedUnit: true
      });
    }

    if (medColIdx >= 0 && colOf.get(id) === medColIdx) {
      return focusViaLinkedTcs(data, id, {
        medUnitShowAllTests: id === "med-unit"
      });
    }

    const selCol = colOf.get(id);
    const isTestFocus = nodeCol > 0 && selCol >= 0 && selCol < nodeCol
      && colOf.get(id) !== unitColIdx
      && (medColIdx < 0 || colOf.get(id) !== medColIdx);
    const keep = new Set([id]);

    if (isTestFocus) {
      for (const v of adj.get(id) || []) keep.add(v);
      for (const u of keep) {
        if (colOf.get(u) !== reqCol) continue;
        for (const v of adj.get(u) || []) {
          if (colOf.get(v) > colOf.get(u)) keep.add(v);
        }
      }
      const queue = [id];
      while (queue.length) {
        const u = queue.shift();
        if (colOf.get(u) >= nodeCol) continue;
        for (const v of adj.get(u) || []) {
          if (keep.has(v)) continue;
          const delta = colOf.get(v) - colOf.get(u);
          if (delta >= 0 || colOf.get(v) >= nodeCol) continue;
          keep.add(v);
          queue.push(v);
        }
      }
    } else {
      for (const dir of [-1, 1]) {
        const queue = [id];
        while (queue.length) {
          const u = queue.shift();
          for (const v of adj.get(u) || []) {
            if (keep.has(v)) continue;
            const delta = colOf.get(v) - colOf.get(u);
            if (delta === 0) continue;
            if (dir === 1 && delta < 1) continue;
            if (dir === -1 && delta > -1) continue;
            keep.add(v);
            queue.push(v);
          }
        }
      }
    }

    const columns = data.columns.map(c => c.focus
      ? Object.assign({}, c, { items: c.items.filter(it => keep.has(itemId(it))) })
      : c);
    const present = new Set();
    columns.forEach(c => c.items.forEach(it => present.add(itemId(it))));

    let outLinks = data.links.filter(l => present.has(l.from) && present.has(l.to));
    if (selCol === reqCol || selCol === parentCol) {
      const allowedReq = allowedReqIdsForSelection(data, id, colOf, reqCol, parentCol);
      outLinks = outLinks.filter(l =>
        keepTcReqRequirementLink(l, colOf, tcCol, reqCol, parentCol, allowedReq));
    }

    return Object.assign({}, data, {
      columns: columns,
      links: outLinks,
      focusTest: isTestFocus
    });
  }

  // ------------------------------------------------------------- state
  const state = {
    data: null,
    overrides: null,
    onDraw: null,
    selected: null,
    previewFocus: null,
    lastPointer: null
  };

  function render(data, overrides) {
    ensureChartPointerHandlers();
    state.data = data;
    state.overrides = overrides || {};
    state.onDraw = state.overrides.onDraw || null;
    return draw();
  }

  function select(id) {
    state.selected = id;
    state.previewFocus = null;
    return draw();
  }

  function clearSelection() {
    if (state.selected === null) return null;
    state.selected = null;
    state.previewFocus = null;
    return draw();
  }

  function itemColumnIn(data, id) {
    if (!data || !id) return -1;
    const itemId = it => (typeof it === "string" ? it : it.id);
    for (let ci = 0; ci < data.columns.length; ci++) {
      const col = data.columns[ci];
      for (const it of col.items) {
        if (itemId(it) === id) return ci;
      }
    }
    return -1;
  }

  function tcColIndex() {
    return state.data ? state.data.columns.findIndex(c => c.id === "tc") : -1;
  }

  function medColIndex() {
    return state.data ? state.data.columns.findIndex(c => c.id === "medium") : -1;
  }

  function isTcItemId(id) {
    const tcCol = tcColIndex();
    return tcCol >= 0 && itemColumnIn(state.data, id) === tcCol;
  }

  function isMediumItemId(id) {
    const medCol = medColIndex();
    return medCol >= 0 && itemColumnIn(state.data, id) === medCol;
  }

  /** TC-column hover preview while a TC or medium item stays the real selection. */
  function shouldPreviewTcOnHover(hoverId) {
    if (!state.data || !state.selected || !hoverId || hoverId === state.selected) return false;
    if (tcColIndex() < 0 || !isTcItemId(hoverId)) return false;
    return isTcItemId(state.selected) || isMediumItemId(state.selected);
  }

  function setTcPreview(id) {
    if (!shouldPreviewTcOnHover(id)) return;
    if (state.previewFocus === id) return;
    state.previewFocus = id;
    draw({ preserveScroll: true });
  }

  function clearTcPreview() {
    if (!state.previewFocus) return;
    state.previewFocus = null;
    draw({ preserveScroll: true });
  }

  function syncTcPreviewFromPointer() {
    if (!state.data || !state.lastPointer) return;
    if (!state.selected || (!isTcItemId(state.selected) && !isMediumItemId(state.selected))) {
      clearTcPreview();
      return;
    }
    const el = document.elementFromPoint(state.lastPointer.x, state.lastPointer.y);
    const node = el && el.closest ? el.closest(".node") : null;
    const id = node && node.getAttribute ? node.getAttribute("data-id") : null;
    if (id && shouldPreviewTcOnHover(id)) setTcPreview(id);
    else clearTcPreview();
  }

  function ensureChartPointerHandlers() {
    const root = document.getElementById("chart");
    if (!root || root.dataset.tcPreviewPointer) return;
    root.dataset.tcPreviewPointer = "1";
    root.addEventListener("pointermove", e => {
      state.lastPointer = { x: e.clientX, y: e.clientY };
      syncTcPreviewFromPointer();
    });
    root.addEventListener("pointerleave", () => {
      state.lastPointer = null;
      clearTcPreview();
    });
  }

  // ------------------------------------------------------------- rendering
  function draw(opts) {
    opts = opts || {};
    const root = document.getElementById("chart");
    let savedScroll = null;
    if (opts.preserveScroll) {
      const prevScroll = root.querySelector(".chart-scroll-body");
      if (prevScroll) {
        savedScroll = { top: prevScroll.scrollTop, left: prevScroll.scrollLeft };
      }
    }

    const focusId = state.previewFocus ?? state.selected;
    const data = focusId ? focusData(state.data, focusId) : state.data;
    const o = Object.assign({}, DEFAULTS, state.data.options || {}, state.overrides);
    const model = buildModel(data, state.data);
    const pl = pairLinks(model);
    const crossings = o.optimize ? optimize(model, o.passes) : totalCrossings(model, pl);

    root.innerHTML = "";

    const cols = model.columns, n = cols.length;
    const colH = col => columnStackHeight(col.order, model.dummies, o);
    const contentH = Math.max(0, ...cols.map(colH));
    const width = o.padX * 2 + n * o.nodeWidth + (n - 1) * o.columnGap;
    const height = o.padTop + contentH + o.padBottom;

    const nodeColIdx = data.columns.findIndex(c => c.id === "node");
    const reqColIdx = data.columns.findIndex(c => c.id === "req");
    const parentColIdx = data.columns.findIndex(c => c.id === "parent");
    const itemCol = new Map();
    data.columns.forEach((c, ci) => c.items.forEach(it => {
      const id = typeof it === "string" ? it : it.id;
      itemCol.set(id, ci);
    }));
    function isNodeReqLink(from, to) {
      if (nodeColIdx < 0 || reqColIdx < 0) return false;
      const a = itemCol.get(from), b = itemCol.get(to);
      return (a === nodeColIdx && b === reqColIdx) || (a === reqColIdx && b === nodeColIdx);
    }
    function isReqParentLink(from, to) {
      if (reqColIdx < 0 || parentColIdx < 0) return false;
      const a = itemCol.get(from), b = itemCol.get(to);
      return (a === reqColIdx && b === parentColIdx) || (a === parentColIdx && b === reqColIdx);
    }

    const scrollSlack = o.scrollSlack != null ? o.scrollSlack : 1000;
    const header = document.createElement("div");
    header.className = "chart-col-header";
    header.style.width = width + "px";
    header.style.paddingLeft = o.padX + "px";
    header.style.gap = o.columnGap + "px";
    cols.forEach(col => {
      const cell = document.createElement("div");
      cell.className = "chart-col-header-cell";
      cell.style.width = o.nodeWidth + "px";
      cell.textContent = col.label;
      header.appendChild(cell);
    });
    const headerWrap = document.createElement("div");
    headerWrap.className = "chart-col-header-wrap";
    headerWrap.appendChild(header);

    const inner = document.createElement("div");
    inner.className = "chart-scroll-inner";
    inner.style.width = width + "px";
    inner.style.paddingTop = scrollSlack + "px";
    inner.style.paddingBottom = scrollSlack + "px";

    const svgClass = "alluvial"
      + (data.focusTest ? " test-focus" : "")
      + (data.focusMedUnit ? " focus-med-unit" : "");
    const svg = svgEl("svg", {
      class: svgClass, width: width, height: height,
      viewBox: "0 0 " + width + " " + height
    });
    svg.addEventListener("click", clearSelection);
    inner.appendChild(svg);

    const scrollBody = document.createElement("div");
    scrollBody.className = "chart-scroll-body";
    scrollBody.appendChild(inner);
    root.appendChild(headerWrap);
    root.appendChild(scrollBody);
    if (savedScroll) restoreChartScroll(scrollBody, headerWrap, savedScroll);
    else centerChartScroll(scrollBody, scrollSlack, height, width, headerWrap);
    let syncScroll = false;
    scrollBody.addEventListener("scroll", () => {
      if (syncScroll) return;
      syncScroll = true;
      headerWrap.scrollLeft = scrollBody.scrollLeft;
      syncScroll = false;
    });
    headerWrap.addEventListener("scroll", () => {
      if (syncScroll) return;
      syncScroll = true;
      scrollBody.scrollLeft = headerWrap.scrollLeft;
      syncScroll = false;
    });

    const colX = cols.map((_, ci) => o.padX + ci * (o.nodeWidth + o.columnGap));

    // slot positions for every item, including dummies
    const box = new Map();
    cols.forEach((col, ci) => {
      const y0 = o.padTop + (contentH - colH(col)) / 2;
      const color = o.palette[ci % o.palette.length];
      assignColumnBoxes(col, y0, colX[ci], color, model, o, box);
    });

    // links: one path per link, passing through its dummy slots
    const linkG = svgEl("g", { class: "links" }, svg);
    const nodeG = svgEl("g", { class: "nodes" }, svg);
    const adj = new Map();
    const linkEnds = new Map();
    const addAdj = (id, other, el) => {
      if (!adj.has(id)) adj.set(id, []);
      adj.get(id).push({ other: other, el: el });
    };

    model.links.forEach(l => {
      const last = l.chain.length - 1;
      const pts = l.chain.map((id, i) => {
        const b = box.get(id);
        const x = i === 0 ? b.x + o.nodeWidth
                : i === last ? b.x
                : b.x + o.nodeWidth / 2;
        const bh = b.h != null ? b.h : o.nodeHeight;
        return { x: x, y: b.y + bh / 2 };
      });
      let d = "M" + pts[0].x + "," + pts[0].y;
      for (let i = 0; i + 1 < pts.length; i++) {
        const p = pts[i], q = pts[i + 1], xm = (p.x + q.x) / 2;
        d += " C" + xm + "," + p.y + " " + xm + "," + q.y + " " + q.x + "," + q.y;
      }
      let linkClass = "link";
      const sel = state.selected;
      if (sel && (l.from === sel || l.to === sel)) linkClass += " link-verify-on";
      if (data.focusTest && isNodeReqLink(l.from, l.to)) linkClass += " link-node-req-dim";
      if (isReqParentLink(l.from, l.to)) linkClass += " link-req-parent";
      const attrs = { class: linkClass, d: d };
      if (l.verify) attrs["data-verify"] = l.verify;
      const el = svgEl("path", attrs, linkG);
      linkEnds.set(el, { from: l.from, to: l.to });
      addAdj(l.from, l.to, el);
      addAdj(l.to, l.from, el);
    });

    // nodes (real items only) + hover behavior
    const nodeEls = new Map();
    const allLinks = Array.from(linkG.children);

    // Detail panel above the diagram, so it never covers links or items.
    // Created automatically if the page does not contain #alluvial-detail.
    // Put a <div id="alluvial-detail"> next to #chart in the page to control where it appears.
    let panel = document.getElementById("alluvial-detail");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "alluvial-detail";
      root.parentNode.insertBefore(panel, root);
    }
    panel.classList.add("alluvial-detail");

    function tableColumnWidths(columns, rows) {
      const weights = columns.map((col, ci) => {
        let w = String(col).length;
        for (const row of rows) w += String(row[ci] ?? "").length;
        return w;
      });
      const total = weights.reduce((a, b) => a + b, 0) || 1;
      const minPct = 22;
      const maxPct = 78;
      let pcts = weights.map(w => (100 * w) / total);
      pcts = pcts.map(p => Math.min(maxPct, Math.max(minPct, p)));
      const sum = pcts.reduce((a, b) => a + b, 0);
      return pcts.map(p => `${((100 * p) / sum).toFixed(1)}%`);
    }

    // Builds a table from { columns: [...], rows: [[...], ...] }
    function buildTable(t) {
      const table = document.createElement("table");
      table.className = "alluvial-detail-table";
      const widths = tableColumnWidths(t.columns, t.rows);
      const colgroup = document.createElement("colgroup");
      widths.forEach(w => {
        const col = document.createElement("col");
        col.style.width = w;
        colgroup.appendChild(col);
      });
      table.appendChild(colgroup);
      const head = document.createElement("tr");
      t.columns.forEach(c => {
        const th = document.createElement("th");
        th.textContent = c;
        head.appendChild(th);
      });
      const thead = document.createElement("thead");
      thead.appendChild(head);
      table.appendChild(thead);
      const tbody = document.createElement("tbody");
      t.rows.forEach(r => {
        const tr = document.createElement("tr");
        r.forEach(cell => {
          const td = document.createElement("td");
          td.textContent = cell;
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
      return table;
    }

    function appendLabeledBlock(parent, label, value) {
      const block = document.createElement("div");
      block.className = "alluvial-detail-field";
      const lab = document.createElement("div");
      lab.className = "alluvial-detail-label";
      lab.textContent = label;
      const body = document.createElement("div");
      body.textContent = value;
      block.appendChild(lab);
      block.appendChild(body);
      parent.appendChild(block);
    }

    function showDetail(id) {
      const text = model.itemText.get(id);
      const table = model.itemTable.get(id);
      panel.innerHTML = "";
      const title = document.createElement("div");
      title.className = "alluvial-detail-title";
      title.textContent = model.itemLabel.get(id) || id;
      panel.appendChild(title);
      if (text) {
        const body = document.createElement("div");
        body.className = "alluvial-detail-body";
        body.textContent = text;
        panel.appendChild(body);
      }
      if (table) {
        if (table.testName) appendLabeledBlock(panel, "Test Name", table.testName);
        if (table.description) appendLabeledBlock(panel, "Description", table.description);
        const tableText = table.text || table.notes;
        if (tableText) {
          const body = document.createElement("div");
          body.className = "alluvial-detail-body";
          body.textContent = tableText;
          panel.appendChild(body);
        }
        if (table.columns && table.rows) panel.appendChild(buildTable(table));
      }
      const cov = model.itemCoverage.get(id);
      if (cov) {
        const covText = {
          full: "Fully covered: \u2713 — verified by TC (verify: full) or all child L3 requirements covered",
          partial: "Not fully covered: (\u2713) — partially verified by TC or child L3 requirements",
          none: "No test coverage marked"
        };
        appendLabeledBlock(panel, "Test coverage", covText[cov] || cov);
      }
      panel.classList.add("visible");
    }
    function hideDetail() {
      panel.classList.remove("visible");
      panel.innerHTML = '<div class="alluvial-detail-empty">Hover an item to see its details.</div>';
    }
    hideDetail();

    const unitColIdx = data.columns.findIndex(c => c.id === "unit");
    const medColIdx = data.columns.findIndex(c => c.id === "medium");
    const tcColIdx = data.columns.findIndex(c => c.id === "tc");
    const tcUnitViaMed = new Map();
    if (state.data && unitColIdx >= 0 && tcColIdx >= 0) {
      const fullCol = new Map();
      state.data.columns.forEach((c, ci) => c.items.forEach(it => {
        fullCol.set(typeof it === "string" ? it : it.id, ci);
      }));
      const tcMed = new Set();
      state.data.links.forEach(l => {
        if (l.to === "med-unit" && fullCol.get(l.from) === tcColIdx) tcMed.add(l.from);
      });
      state.data.links.forEach(l => {
        if (!tcMed.has(l.from) || fullCol.get(l.to) !== unitColIdx) return;
        if (!tcUnitViaMed.has(l.from)) tcUnitViaMed.set(l.from, []);
        tcUnitViaMed.get(l.from).push(l.to);
      });
    }

    function applyHighlight(id) {
      svg.classList.add("active");
      const g = nodeEls.get(id);
      if (g) g.classList.add("hl");
      (adj.get(id) || []).forEach(({ other, el }) => {
        el.classList.add("hl");
        const og = nodeEls.get(other);
        if (og) og.classList.add("hl");
      });
      (tcUnitViaMed.get(id) || []).forEach(ut => {
        const mg = nodeEls.get("med-unit");
        if (mg) mg.classList.add("hl");
        const ug = nodeEls.get(ut);
        if (ug) ug.classList.add("hl");
        (adj.get("med-unit") || []).forEach(({ other, el }) => {
          if (other === ut) el.classList.add("hl");
        });
      });
    }

    function usesLinkedTcCascade(id) {
      const col = itemCol.get(id);
      return (unitColIdx >= 0 && col === unitColIdx) || (medColIdx >= 0 && col === medColIdx);
    }

    function highlightLinkedTcCascade(id) {
      svg.classList.add("active");
      applyHighlight(id);
      if (state.data) {
        linkedTcsForItem(state.data, id).forEach(tc => applyHighlight(tc));
      }
    }

    function highlightSelection() {
      const focusId = state.previewFocus ?? state.selected;
      if (!focusId) return;
      resetInteractionClasses();
      if (usesLinkedTcCascade(focusId)) highlightLinkedTcCascade(focusId);
      else applyHighlight(focusId);
      syncReqParentLinks(null);
      if (nodeColIdx >= 0 && itemCol.get(focusId) === nodeColIdx) {
        highlightReqParentLinks();
      }
      showDetail(focusId);
    }

    function reachableFromFocused(start, onlyTcsForUnit) {
      const startCol = itemCol.get(start);
      const seen = new Set([start]);
      const q = [start];
      while (q.length) {
        const u = q.shift();
        const uCol = itemCol.get(u);
        for (const { other } of adj.get(u) || []) {
          if (seen.has(other)) continue;
          const oc = itemCol.get(other);
          if (oc === startCol && other !== start) continue;
          // TC / medium / unit hover: show verify + execution, not node column via L3
          if (nodeColIdx >= 0 && startCol < nodeColIdx && oc === nodeColIdx) continue;
          if (onlyTcsForUnit && tcColIdx >= 0 && oc === tcColIdx && !onlyTcsForUnit.has(other)) {
            continue;
          }
          seen.add(other);
          q.push(other);
        }
      }
      return seen;
    }

    function syncReqParentLinks(hoverId) {
      let show = false;
      if (hoverId != null) {
        const c = itemCol.get(hoverId);
        show = c === reqColIdx || c === parentColIdx;
      } else if (state.selected) {
        const c = itemCol.get(state.selected);
        show = c === reqColIdx || c === parentColIdx
          || (nodeColIdx >= 0 && c === nodeColIdx);
      }
      svg.classList.toggle("show-req-parent", show);
    }

    function highlightReqParentLinks() {
      allLinks.forEach(el => {
        const ends = linkEnds.get(el);
        if (!ends || !isReqParentLink(ends.from, ends.to)) return;
        el.classList.add("hl");
      });
    }

    function resetInteractionClasses() {
      svg.classList.remove("active");
      nodeEls.forEach(g => g.classList.remove("hl"));
      allLinks.forEach(p => p.classList.remove("hl", "hover-hide"));
    }

    function applyFocusSet(focus, tcReqFilter) {
      svg.classList.add("active");
      focus.forEach(nid => {
        const g = nodeEls.get(nid);
        if (g) g.classList.add("hl");
      });
      allLinks.forEach(el => {
        const ends = linkEnds.get(el);
        if (!ends) return;
        if (tcReqFilter) {
          const link = { from: ends.from, to: ends.to };
          if (!keepTcReqRequirementLink(link, tcReqFilter.colOf, tcReqFilter.tcCol,
              tcReqFilter.reqCol, tcReqFilter.parentCol, tcReqFilter.allowedReq)) {
            el.classList.add("hover-hide");
            return;
          }
        }
        if (focus.has(ends.from) && focus.has(ends.to)) el.classList.add("hl");
        else el.classList.add("hover-hide");
      });
    }

    function colOfFromData(data) {
      const colOf = new Map();
      const itemId = it => (typeof it === "string" ? it : it.id);
      data.columns.forEach((c, ci) => c.items.forEach(it => colOf.set(itemId(it), ci)));
      return colOf;
    }

    function focusForReqHover(reqId) {
      const colOfFull = colOfFromData(state.data);
      const rCol = state.data.columns.findIndex(c => c.id === "req");
      const pCol = state.data.columns.findIndex(c => c.id === "parent");
      const allowedReq = allowedReqIdsForSelection(state.data, reqId, colOfFull, rCol, pCol);
      const focus = new Set(allowedReq);
      linkedTcsForItem(state.data, reqId).forEach(tc => focus.add(tc));
      (adj.get(reqId) || []).forEach(({ other }) => {
        if (nodeColIdx >= 0 && itemCol.get(other) === nodeColIdx) focus.add(other);
      });
      return focus;
    }

    function focusForUnitTestHover(testId) {
      const testIds = new Set([testId]);
      if (state.selected && unitColIdx >= 0 && itemCol.get(state.selected) === unitColIdx) {
        testIds.add(state.selected);
      }
      const linkedTcs = new Set();
      testIds.forEach(tid => linkedTcsForItem(state.data, tid).forEach(tc => linkedTcs.add(tc)));
      const focus = new Set([...testIds, "med-unit", ...linkedTcs]);
      const queue = [...linkedTcs];
      while (queue.length) {
        const u = queue.shift();
        for (const { other } of adj.get(u) || []) {
          if (focus.has(other)) continue;
          const oc = itemCol.get(other);
          if (unitColIdx >= 0 && oc === unitColIdx && !testIds.has(other)) continue;
          if (tcColIdx >= 0 && oc === tcColIdx) continue;
          if (nodeColIdx >= 0 && oc === nodeColIdx) continue;
          focus.add(other);
          queue.push(other);
        }
      }
      return focus;
    }

    function updateInteractionHighlight(hoverId) {
      resetInteractionClasses();
      if (state.previewFocus) {
        highlightSelection();
        return;
      }
      if (state.selected) {
        if (hoverId == null || hoverId === state.selected) {
          highlightSelection();
          return;
        }
        if (shouldPreviewTcOnHover(hoverId)) {
          highlightSelection();
          return;
        }
        const hCol = itemCol.get(hoverId);
        const selCol = state.selected ? itemCol.get(state.selected) : -1;
        let focus;
        const hoverUnitWhileUnitContext = state.data && unitColIdx >= 0 && hCol === unitColIdx
          && (state.selected === "med-unit" || selCol === unitColIdx);
        if (hoverUnitWhileUnitContext) {
          focus = focusForUnitTestHover(hoverId);
        } else if (state.data && (hCol === reqColIdx || hCol === parentColIdx)) {
          focus = focusForReqHover(hoverId);
        } else {
          focus = reachableFromFocused(hoverId);
        }
        let tcReqFilter;
        if (state.data && (hCol === reqColIdx || hCol === parentColIdx)) {
          const colOfFull = colOfFromData(state.data);
          const rCol = state.data.columns.findIndex(c => c.id === "req");
          const pCol = state.data.columns.findIndex(c => c.id === "parent");
          const tCol = state.data.columns.findIndex(c => c.id === "tc");
          tcReqFilter = {
            colOf: colOfFull,
            tcCol: tCol,
            reqCol: rCol,
            parentCol: pCol,
            allowedReq: allowedReqIdsForSelection(state.data, hoverId, colOfFull, rCol, pCol)
          };
        }
        applyFocusSet(focus, tcReqFilter);
        syncReqParentLinks(hoverId);
        if (svg.classList.contains("show-req-parent")) {
          const endsInFocus = id => focus.has(id);
          allLinks.forEach(el => {
            const ends = linkEnds.get(el);
            if (!ends || !isReqParentLink(ends.from, ends.to)) return;
            if (endsInFocus(ends.from) && endsInFocus(ends.to)) el.classList.add("hl");
          });
        }
        return;
      }
      if (hoverId == null) {
        syncReqParentLinks(null);
        hideDetail();
        return;
      }
      syncReqParentLinks(hoverId);
      if (usesLinkedTcCascade(hoverId)) highlightLinkedTcCascade(hoverId);
      else applyHighlight(hoverId);
    }

    const labelMaxW = o.nodeWidth - 16;
    cols.forEach(col => col.order.forEach(id => {
      if (model.dummies.has(id)) return;
      const b = box.get(id);
      const g = svgEl("g", { class: "node", "data-id": id }, nodeG);
      const nh = b.h != null ? b.h : o.nodeHeight;
      svgEl("rect", {
        x: b.x, y: b.y, width: o.nodeWidth, height: nh,
        rx: 6, fill: b.color
      }, g);
      const baseLabel = model.itemLabel.get(id) || id;
      const cov = (col.id === "req" || col.id === "parent") ? model.itemCoverage.get(id) : undefined;
      const tcCount = cov ? (model.itemTcCount.get(id) || 0) : 0;
      const fullLabel = baseLabel + (cov ? coverageLabel(cov, tcCount) : "");
      const boxLabel = col.id === "unit" ? nodeLabelEllipsis(fullLabel, labelMaxW) : fullLabel;
      if (boxLabel !== fullLabel) {
        const tip = svgEl("title", {}, g);
        tip.textContent = fullLabel;
      }
      svgEl("text", {
        x: b.x + o.nodeWidth / 2, y: b.y + nh / 2,
        "text-anchor": "middle", "dominant-baseline": "central", class: "node-label",
        fill: labelColor(b.color, o)
      }, g).textContent = boxLabel;
      if (data.focusMedUnit && MEDIUM_UNIT_OTHER.has(id)) g.classList.add("node-med-dim");
      if (state.selected === id) g.classList.add("sel");
      g.addEventListener("mouseenter", () => {
        if (state.previewFocus) {
          showDetail(state.previewFocus);
          return;
        }
        if (shouldPreviewTcOnHover(id)) return;
        updateInteractionHighlight(id);
        showDetail(id);
      });
      g.addEventListener("click", e => {
        e.stopPropagation();
        select(id);
      });
      g.addEventListener("mouseleave", () => {
        if (state.previewFocus) return;
        updateInteractionHighlight(null);
        if (state.selected) showDetail(state.selected);
        else hideDetail();
      });
      nodeEls.set(id, g);
    }));

    if (state.previewFocus ?? state.selected) highlightSelection();
    else syncReqParentLinks(null);

    const result = { crossings: crossings, columns: n, links: model.links.length, selected: state.selected };
    if (state.onDraw) state.onDraw(result);
    if (state.lastPointer) requestAnimationFrame(syncTcPreviewFromPointer);
    return result;
  }

  window.AlluvialRender = { render: render, select: select, clearSelection: clearSelection };
})();

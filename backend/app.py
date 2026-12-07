"""ExoAtlas REST API – Exoplanet exploration with PCA and clustering."""
import io
import numpy as np
import pandas as pd
from flask import Flask, Response, jsonify, request
from flask_cors import CORS

from config import ALGORITHMS, DEFAULT_ALGO, DEFAULT_K, FEATURE_META, FEATURES, OPTIONAL_COLS
from pca_clustering import get_engine
from physics import PLANET_TYPES, add_derived, describe_planet

app = Flask(__name__)
CORS(app)

RAW_COLS = FEATURES
DERIVED = ["density", "gravity", "escape_velocity", "esi"]
CAT = ["planet_type", "temp_class", "star_class"]


# ------------------------------------------------------------------ helpers
def params():
    algo = request.args.get("algo", DEFAULT_ALGO)
    k = request.args.get("k", DEFAULT_K, type=int)
    npc = request.args.get("npc", None, type=int)
    eps = request.args.get("eps", 0.4, type=float)
    return get_engine().cluster(algo, k, npc, eps)


def r(x, n=3):
    return None if x is None else round(float(x), n)


def record(i, res, full=False):
    e = get_engine()
    p = e.planets.iloc[i]
    c = int(res["labels"][i])
    out = {"id": int(i), "pl_name": p["pl_name"], "cluster": c,
           "cluster_name": res["names"][c]["name"]}
    for col in RAW_COLS + DERIVED:
        out[col] = r(p[col], 4)
    for col in CAT:
        out[col] = p[col]
    out["habitable_candidate"] = bool(p["habitable_candidate"])
    for col in OPTIONAL_COLS:
        if col in e.planets.columns:
            v = p[col]
            out[col] = None if v is None or (isinstance(v, float) and np.isnan(v)) else (
                v.item() if hasattr(v, "item") else v)
    if full:
        out["pc"] = [r(v) for v in e.Z[i]]
    return out


def percentiles(values_by_feature):
    e = get_engine()
    out = {}
    for f in FEATURES + ["esi", "density"]:
        col = e.planets[f].to_numpy()
        out[f] = r(100.0 * (col < values_by_feature[f]).mean(), 1)
    return out


def similar_to(z, res, exclude=None, n=5):
    e = get_engine()
    items = []
    for j, d in e.nearest(z, n, exclude):
        rec = record(j, res)
        rec["distance"] = r(d)
        items.append(rec)
    return items


def find_index(name):
    return get_engine().name_index.get(name.strip().lower())


# ------------------------------------------------------------------ endpoints
@app.get("/api/health")
def health():
    e = get_engine()
    return jsonify({"status": "ok", "planets": len(e.planets), "algorithms": ALGORITHMS})


@app.get("/api/meta")
def meta():
    e = get_engine()
    return jsonify({"features": FEATURE_META, "algorithms": ALGORITHMS, "default_k": DEFAULT_K,
                    "default_npc": e.default_npc, "planet_types": PLANET_TYPES,
                    "has_discovery": "disc_year" in e.planets.columns})


@app.get("/api/dashboard")
def dashboard():
    e, res = get_engine(), params()
    P = e.planets
    ratios = e.pca.explained_variance_ratio_
    npc = res["npc"]
    counts = {int(c): int((res["labels"] == c).sum()) for c in res["names"]}
    data = {
        "total_planets": int(len(P)),
        "raw_rows": e.quality["raw_rows"],
        "dropped_rows": e.quality["raw_rows"] - int(len(P)),
        "n_clusters": res["k"],
        "algo": res["algo"], "npc": npc,
        "pca_variance": r(ratios[:npc].sum(), 4),
        "pc1": r(ratios[0], 4), "pc2": r(ratios[1], 4), "pc3": r(ratios[2], 4),
        "silhouette": r(res["metrics"]["silhouette"], 3),
        "habitable_candidates": int(P["habitable_candidate"].sum()),
        "clusters": [{"id": c, "name": res["names"][c]["name"], "count": n} for c, n in counts.items()],
        "type_counts": [{"name": t, "count": int((P["planet_type"] == t).sum())} for t in PLANET_TYPES],
        "star_counts": [{"name": s, "count": int((P["star_class"] == s).sum())}
                        for s in ["O", "B", "A", "F", "G", "K", "M"]],
        "temp_counts": [{"name": s, "count": int((P["temp_class"] == s).sum())}
                        for s in ["Frozen", "Temperate", "Warm", "Hot", "Scorching"]],
        "top_esi": [record(int(i), res) for i in P["esi"].nlargest(5).index],
    }
    if "disc_year" in P.columns:
        yr = P.dropna(subset=["disc_year"]).groupby("disc_year").size()
        data["discovery_timeline"] = [{"year": int(y), "count": int(c)} for y, c in yr.items()]
    return jsonify(data)


@app.get("/api/points")
def points():
    """Columnar payload for the 3D galaxy and 2D scatter plots."""
    e, res = get_engine(), params()
    P = e.planets
    t_idx = {t: i for i, t in enumerate(PLANET_TYPES)}
    return jsonify({
        "names": P["pl_name"].tolist(),
        "pc1": np.round(e.Z[:, 0], 3).tolist(),
        "pc2": np.round(e.Z[:, 1], 3).tolist(),
        "pc3": np.round(e.Z[:, 2], 3).tolist(),
        "cluster": res["labels"].tolist(),
        "type": [t_idx[t] for t in P["planet_type"]],
        "rade": np.round(P["pl_rade"], 3).tolist(),
        "bmasse": np.round(P["pl_bmasse"], 3).tolist(),
        "eqt": np.round(P["pl_eqt"], 1).tolist(),
        "orbper": np.round(P["pl_orbper"], 3).tolist(),
        "teff": np.round(P["st_teff"], 0).tolist(),
        "esi": np.round(P["esi"], 3).tolist(),
        "cluster_names": {str(k): v["name"] for k, v in res["names"].items()},
        "k": res["k"],
    })


@app.get("/api/planets")
def planets():
    e, res = get_engine(), params()
    P = e.planets.copy()
    P["cluster"] = res["labels"]
    q = request.args.get("q", "").strip().lower()
    if q:
        P = P[P["pl_name"].str.lower().str.contains(q, regex=False)]
    for key, col in [("type", "planet_type"), ("temp", "temp_class"), ("star", "star_class")]:
        v = request.args.get(key)
        if v:
            P = P[P[col] == v]
    cl = request.args.get("cluster", type=int)
    if cl is not None:
        P = P[P["cluster"] == cl]
    if request.args.get("habitable") == "1":
        P = P[P["habitable_candidate"]]
    for f in RAW_COLS + ["esi"]:
        lo, hi = request.args.get(f"{f}_min", type=float), request.args.get(f"{f}_max", type=float)
        if lo is not None:
            P = P[P[f] >= lo]
        if hi is not None:
            P = P[P[f] <= hi]
    sort = request.args.get("sort", "pl_name")
    if sort in RAW_COLS + DERIVED + ["pl_name"]:
        P = P.sort_values(sort, ascending=request.args.get("order", "asc") == "asc")
    page = max(request.args.get("page", 1, type=int), 1)
    limit = min(max(request.args.get("limit", 24, type=int), 1), 100)
    total = len(P)
    rows = [record(int(i), res) for i in P.index[(page - 1) * limit: page * limit]]
    return jsonify({"total": total, "page": page, "pages": max(1, -(-total // limit)), "planets": rows})


@app.get("/api/search")
def search():
    q = request.args.get("q", "").strip().lower()
    if len(q) < 1:
        return jsonify([])
    e, res = get_engine(), params()
    names = e.planets["pl_name"]
    starts = names[names.str.lower().str.startswith(q)].index.tolist()
    contains = names[names.str.lower().str.contains(q, regex=False)].index.tolist()
    ids = list(dict.fromkeys(starts + contains))[:8]
    return jsonify([{"id": i, "pl_name": names[i], "cluster": int(res["labels"][i]),
                     "planet_type": e.planets["planet_type"][i]} for i in ids])


@app.get("/api/planet/<path:name>")
def planet(name):
    e, res = get_engine(), params()
    i = find_index(name)
    if i is None:
        return jsonify({"error": f"Planet '{name}' not found"}), 404
    rec = record(i, res, full=True)
    rec["percentiles"] = percentiles(e.planets.iloc[i])
    rec["description"] = describe_planet(e.planets.iloc[i].to_dict())
    rec["similar"] = similar_to(e.Z[i], res, exclude=i, n=6)
    rec["cluster_info"] = res["names"][rec["cluster"]]
    rec["vs_earth"] = {"radius": r(rec["pl_rade"]), "mass": r(rec["pl_bmasse"]),
                       "gravity": r(rec["gravity"] / 9.807), "year_days": r(rec["pl_orbper"], 2)}
    return jsonify(rec)


@app.get("/api/compare")
def compare():
    e, res = get_engine(), params()
    names = [n for n in request.args.get("names", "").split(",") if n.strip()][:4]
    out = []
    for n in names:
        i = find_index(n)
        if i is None:
            continue
        rec = record(i, res, full=True)
        rec["percentiles"] = percentiles(e.planets.iloc[i])
        out.append(rec)
    return jsonify(out)


@app.get("/api/pca")
def pca_info():
    e = get_engine()
    ev = e.pca.explained_variance_ratio_
    cum = np.cumsum(ev)
    loadings = []
    for j, f in enumerate(FEATURES):
        row = {"feature": f, "label": FEATURE_META[f]["short"]}
        for c in range(len(FEATURES)):
            row[f"PC{c + 1}"] = r(e.pca.components_[c][j], 4)
        loadings.append(row)
    corr = np.corrcoef(e.Xlog.T)
    return jsonify({
        "explained": [{"pc": f"PC{i + 1}", "variance": r(v * 100, 2), "cumulative": r(c * 100, 2),
                       "eigenvalue": r(e.pca.explained_variance_[i], 3)}
                      for i, (v, c) in enumerate(zip(ev, cum))],
        "loadings": loadings,
        "default_npc": e.default_npc,
        "correlation": {"labels": [FEATURE_META[f]["short"] for f in FEATURES],
                        "matrix": np.round(corr, 3).tolist()},
        "interpretation": [
            "PC1 mixes planet size, mass and orbit scale – a 'giant vs. small' axis.",
            "PC2 is dominated by temperature and star temperature – a 'hot vs. cool' axis.",
            "PC3+ capture finer orbit/period structure.",
        ],
    })


@app.get("/api/clusters")
def clusters():
    e, res = get_engine(), params()
    P = e.planets
    profiles = []
    for c in sorted(res["names"]):
        mask = res["labels"] == c
        sub = P[mask]
        if len(sub) == 0:
            continue
        z = e.Xs[mask].mean(axis=0)
        ctr = res["centers"].get(c)
        near = []
        if ctr is not None:
            d = np.linalg.norm(e.Z[mask][:, :res["npc"]] - ctr, axis=1)
            near = [record(int(np.where(mask)[0][j]), res) for j in np.argsort(d)[:4]]
        profiles.append({
            "id": int(c), **res["names"][c], "count": int(mask.sum()),
            "share": r(100 * mask.mean(), 1),
            "medians": {f: r(sub[f].median(), 3) for f in FEATURES},
            "zscores": {FEATURE_META[f]["short"]: r(z[j], 3) for j, f in enumerate(FEATURES)},
            "mean_esi": r(sub["esi"].mean(), 3),
            "habitable": int(sub["habitable_candidate"].sum()),
            "type_mix": {t: int((sub["planet_type"] == t).sum()) for t in PLANET_TYPES},
            "representatives": near,
        })
    return jsonify({"algo": res["algo"], "k": res["k"], "npc": res["npc"], "eps": res["eps"],
                    "metrics": res["metrics"], "profiles": profiles})


@app.get("/api/elbow")
def elbow():
    return jsonify(get_engine().elbow())


@app.get("/api/stats")
def stats():
    e = get_engine()
    P = e.planets
    desc = {}
    hist = {}
    for f in FEATURES + ["esi"]:
        s = P[f]
        desc[f] = {"mean": r(s.mean(), 3), "median": r(s.median(), 3), "std": r(s.std(), 3),
                   "min": r(s.min(), 3), "max": r(s.max(), 3), "q1": r(s.quantile(.25), 3),
                   "q3": r(s.quantile(.75), 3)}
        v = np.log10(s) if f != "esi" else s
        counts, edges = np.histogram(v, bins=24)
        hist[f] = [{"x": r(10 ** ((a + b) / 2) if f != "esi" else (a + b) / 2, 4), "count": int(c)}
                   for a, b, c in zip(edges[:-1], edges[1:], counts)]
    return jsonify({"describe": desc, "histograms": hist, "quality": e.quality})


@app.get("/api/insights")
def insights():
    e, res = get_engine(), params()
    P = e.planets

    def pick(col, fn, title, unit, fmt="{:.2f}"):
        i = int(getattr(P[col], fn)())
        return {"title": title, "planet": P["pl_name"][i], "value": fmt.format(P[col][i]) + unit,
                "cluster": int(res["labels"][i])}
    return jsonify([
        pick("pl_rade", "idxmax", "Largest planet", " R⊕"),
        pick("pl_rade", "idxmin", "Smallest planet", " R⊕"),
        pick("pl_bmasse", "idxmax", "Most massive", " M⊕", "{:.0f}"),
        pick("pl_eqt", "idxmax", "Hottest world", " K", "{:.0f}"),
        pick("pl_eqt", "idxmin", "Coldest world", " K", "{:.0f}"),
        pick("pl_orbper", "idxmin", "Shortest year", " d", "{:.3f}"),
        pick("pl_orbper", "idxmax", "Longest year", " d", "{:.0f}"),
        pick("density", "idxmax", "Densest planet", " g/cm³"),
        pick("density", "idxmin", "Fluffiest planet", " g/cm³", "{:.3f}"),
        pick("esi", "idxmax", "Most Earth-like (ESI)", "", "{:.3f}"),
        pick("st_teff", "idxmax", "Hottest host star", " K", "{:.0f}"),
    ])


@app.post("/api/classify")
def classify():
    """Classify a hypothetical planet: project to PCA space, assign cluster, find lookalikes."""
    e = get_engine()
    body = request.get_json(force=True, silent=True) or {}
    try:
        vals = [float(body[f]) for f in FEATURES]
    except (KeyError, TypeError, ValueError):
        return jsonify({"error": f"Provide numeric values for: {', '.join(FEATURES)}"}), 400
    if any(v <= 0 for v in vals):
        return jsonify({"error": "All values must be positive."}), 400
    res = e.cluster(body.get("algo", DEFAULT_ALGO), int(body.get("k", DEFAULT_K)), body.get("npc"))
    z = e.project(vals)
    c = e.assign(res, z)
    row = pd.DataFrame([dict(zip(FEATURES, vals), pl_name="Hypothetical Planet")])
    row = add_derived(row).iloc[0].to_dict()
    pct = percentiles(row)
    return jsonify({
        "pc": [r(v) for v in z],
        "cluster": int(c), "cluster_info": res["names"].get(c, {"name": "Outlier", "desc": ""}),
        "planet_type": row["planet_type"], "temp_class": row["temp_class"],
        "star_class": row["star_class"],
        "density": r(row["density"]), "gravity": r(row["gravity"]),
        "escape_velocity": r(row["escape_velocity"]), "esi": r(row["esi"]),
        "habitable_candidate": bool(row["habitable_candidate"]),
        "percentiles": pct, "description": describe_planet(row),
        "similar": similar_to(z, res, n=5),
    })


@app.get("/api/export")
def export():
    e, res = get_engine(), params()
    df = e.planets.copy()
    df["cluster"] = res["labels"]
    df["cluster_name"] = [res["names"][c]["name"] for c in res["labels"]]
    for j in range(3):
        df[f"PC{j + 1}"] = e.Z[:, j]
    buf = io.StringIO()
    df.to_csv(buf, index=False)
    return Response(buf.getvalue(), mimetype="text/csv",
                    headers={"Content-Disposition": "attachment; filename=exoatlas_clusters.csv"})


if __name__ == "__main__":
    get_engine()  # warm up caches
    app.run(debug=False, port=5000, threaded=True)

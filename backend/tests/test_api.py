import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from app import app

c = app.test_client()


def test_health():
    assert c.get("/api/health").get_json()["status"] == "ok"


def test_dashboard_and_points():
    d = c.get("/api/dashboard?k=4").get_json()
    assert d["total_planets"] > 1000 and d["n_clusters"] == 4
    p = c.get("/api/points?k=3").get_json()
    assert len(p["names"]) == len(p["pc1"]) == len(p["cluster"])


def test_planet_search_compare():
    name = c.get("/api/planets?limit=2").get_json()["planets"][0]["pl_name"]
    assert c.get(f"/api/planet/{name}").status_code == 200
    assert len(c.get(f"/api/compare?names={name}").get_json()) == 1
    assert c.get("/api/planet/not-a-planet").status_code == 404


def test_classify():
    body = dict(pl_rade=1.0, pl_bmasse=1.0, pl_eqt=255, pl_orbper=365, pl_orbsmax=1, st_teff=5772)
    out = c.post("/api/classify", json=body).get_json()
    assert out["esi"] > 0.9 and "cluster_info" in out
    assert c.post("/api/classify", json={}).status_code == 400


def test_all_algorithms():
    for a in ["kmeans", "gmm", "agglomerative", "dbscan"]:
        assert c.get(f"/api/clusters?algo={a}&k=3").status_code == 200

# ExoAtlas – Exploring and Classifying Exoplanets Using PCA and Clustering

A full-stack data-science project: a **Flask + scikit-learn** backend (PCA, four clustering
algorithms, validation metrics, classifier API) and a **React + Three.js** frontend with an
interactive 3D PCA galaxy, procedural 3D planets and rich analytics.

## Quick start (Windows)
1. Install **Python 3.10+** and **Node.js 18+**.
2. Double-click `start_all.bat` (or run `start_backend.bat` and `start_frontend.bat` in two terminals).
3. Open **http://localhost:5173**

### Manual
```bash
# terminal 1
cd backend
python -m venv venv && venv\Scripts\activate      # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
python app.py                                      # http://localhost:5000

# terminal 2
cd frontend
npm install
npm run dev                                        # http://localhost:5173
```
Tests: `cd backend && pip install pytest && python -m pytest -q tests`

## Features
**Frontend** – Overview dashboard with animated counters and 3D hero · **3D PCA Galaxy**
(5,500 planets, colour by cluster/type/temperature/ESI, hide clusters, centroids, fly-to-planet) ·
Planet Explorer (search, filters, sorting, pagination) · Planet drawer (3D planet, ESI,
percentile ranks, orbital system view, nearest neighbours) · Cluster analysis (elbow/silhouette,
radar fingerprints, mass–radius diagram) · PCA analysis (scree, loadings, correlation heatmap,
distributions) · Compare up to 4 planets (3D size scene + radar) · **Classifier Lab** · Methodology page ·
global search (`Ctrl+K`), CSV export, `Esc` closes the drawer.

**Backend** – `/api/dashboard /points /planets /search /planet/<name> /compare /pca /clusters /elbow
/stats /insights /classify (POST) /export`. Algorithms: K-Means, Gaussian Mixture, Ward
hierarchical, DBSCAN. Metrics: silhouette, Davies–Bouldin, Calinski–Harabasz. Derived physics:
density, gravity, escape velocity, Earth Similarity Index, planet/temperature/star classes.

## Pipeline
1. NASA Exoplanet Archive extract (`backend/data/exoplanets.csv`, 6 features per planet)
2. Drop missing / non-positive / duplicate rows (6,470 → 5,526 planets)
3. log10 transform + standardisation
4. PCA (components kept for clustering = smallest set explaining ≥ 90% variance)
5. Clustering in PCA space; clusters ordered by median radius and auto-named
6. Validation + interactive exploration

## Optional: refresh data
`cd backend && python download_data.py` downloads extra columns (discovery year, method, host, distance);
the dashboard then shows a discovery timeline automatically.

## Notes
- Clusters are statistical groupings, not official astronomical classes. A hypothetical Earth twin
  can land in a "Neptunian" cluster because clusters follow the data density, not the ESI.
- ESI uses equilibrium temperature as a proxy for surface temperature.

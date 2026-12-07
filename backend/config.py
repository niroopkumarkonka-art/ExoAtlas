"""Central configuration for the ExoAtlas backend."""
from pathlib import Path

BASE_DIR = Path(__file__).parent
DATA_PATH = BASE_DIR / "data" / "exoplanets.csv"

# Six physical features used for PCA + clustering (all log10-transformed).
FEATURES = ["pl_rade", "pl_bmasse", "pl_eqt", "pl_orbper", "pl_orbsmax", "st_teff"]

FEATURE_META = {
    "pl_rade":    {"label": "Radius",            "unit": "R⊕", "short": "Radius"},
    "pl_bmasse":  {"label": "Mass",              "unit": "M⊕", "short": "Mass"},
    "pl_eqt":     {"label": "Equilibrium Temp.", "unit": "K",  "short": "Temp"},
    "pl_orbper":  {"label": "Orbital Period",    "unit": "d",  "short": "Period"},
    "pl_orbsmax": {"label": "Semi-major Axis",   "unit": "AU", "short": "Orbit"},
    "st_teff":    {"label": "Star Temperature",  "unit": "K",  "short": "Star T"},
}

# Optional columns (present if you re-run download_data.py).
OPTIONAL_COLS = ["hostname", "disc_year", "discoverymethod", "sy_dist"]

DEFAULT_ALGO = "kmeans"
DEFAULT_K = 4
VARIANCE_TARGET = 0.90      # PCs kept for clustering = smallest n with >= 90% variance
RANDOM_STATE = 42
ALGORITHMS = ["kmeans", "gmm", "agglomerative", "dbscan"]

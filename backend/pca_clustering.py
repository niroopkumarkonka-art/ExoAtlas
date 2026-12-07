"""PCA + clustering engine (cached)."""
from functools import lru_cache

import numpy as np
from sklearn.cluster import DBSCAN, AgglomerativeClustering, KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import calinski_harabasz_score, davies_bouldin_score, silhouette_score
from sklearn.mixture import GaussianMixture
from sklearn.neighbors import NearestNeighbors

from config import ALGORITHMS, DEFAULT_ALGO, DEFAULT_K, FEATURES, RANDOM_STATE, VARIANCE_TARGET
from preprocessing import data_quality, load_data, log_transform, scale_data


class Engine:
    def __init__(self):
        self.planets, self.raw = load_data()
        self.quality = data_quality(self.raw)
        self.Xs, self.scaler, self.Xlog = scale_data(self.planets)
        self.pca = PCA(n_components=len(FEATURES), random_state=RANDOM_STATE).fit(self.Xs)
        self.Z = self.pca.transform(self.Xs)
        cum = np.cumsum(self.pca.explained_variance_ratio_)
        self.default_npc = int(np.searchsorted(cum, VARIANCE_TARGET) + 1)
        self.nn = NearestNeighbors(n_neighbors=9).fit(self.Z)
        self.name_index = {n.lower(): i for i, n in enumerate(self.planets["pl_name"])}
        self._cache = {}

    # ---------- clustering ----------
    def _fit(self, algo, k, npc, eps):
        Z = self.Z[:, :npc]
        if algo == "kmeans":
            m = KMeans(k, n_init=10, random_state=RANDOM_STATE).fit(Z)
            labels = m.labels_
        elif algo == "gmm":
            m = GaussianMixture(k, random_state=RANDOM_STATE, n_init=2).fit(Z)
            labels = m.predict(Z)
        elif algo == "agglomerative":
            labels = AgglomerativeClustering(k, linkage="ward").fit_predict(Z)
        elif algo == "dbscan":
            labels = DBSCAN(eps=eps, min_samples=8).fit_predict(Z)
        else:
            raise ValueError(f"unknown algorithm {algo}")
        return self._relabel(labels)

    def _relabel(self, labels):
        """Order clusters by median planet radius so IDs are stable & meaningful."""
        ids = [c for c in np.unique(labels) if c != -1]
        r = self.planets["pl_rade"].to_numpy()
        order = sorted(ids, key=lambda c: np.median(r[labels == c]))
        remap = {old: new for new, old in enumerate(order)}
        remap[-1] = -1
        return np.array([remap[x] for x in labels])

    def cluster(self, algo=DEFAULT_ALGO, k=DEFAULT_K, npc=None, eps=0.4):
        algo = algo if algo in ALGORITHMS else DEFAULT_ALGO
        k = int(min(max(k, 2), 10))
        npc = int(min(max(npc or self.default_npc, 2), len(FEATURES)))
        eps = round(float(eps), 2)
        key = (algo, k if algo != "dbscan" else 0, npc, eps if algo == "dbscan" else 0)
        if key in self._cache:
            return self._cache[key]
        labels = self._fit(algo, k, npc, eps)
        Z = self.Z[:, :npc]
        valid = labels != -1
        n_cl = len(set(labels[valid]))
        metrics = {"silhouette": None, "davies_bouldin": None, "calinski_harabasz": None}
        if n_cl >= 2 and valid.sum() > n_cl:
            idx = np.random.RandomState(RANDOM_STATE).choice(
                np.where(valid)[0], min(3000, valid.sum()), replace=False)
            metrics["silhouette"] = float(silhouette_score(Z[idx], labels[idx]))
            metrics["davies_bouldin"] = float(davies_bouldin_score(Z[valid], labels[valid]))
            metrics["calinski_harabasz"] = float(calinski_harabasz_score(Z[valid], labels[valid]))
        centers = {int(c): Z[labels == c].mean(axis=0) for c in set(labels) if c != -1}
        res = {"algo": algo, "k": n_cl, "npc": npc, "eps": eps, "labels": labels,
               "metrics": metrics, "centers": centers, "names": self._name_clusters(labels)}
        self._cache[key] = res
        return res

    def _name_clusters(self, labels):
        P, out, used = self.planets, {}, {}
        for c in sorted(set(labels)):
            sub = P[labels == c]
            if c == -1:
                out[-1] = {"name": "Outliers", "desc": "Planets DBSCAN treats as noise."}
                continue
            r, t, per = sub["pl_rade"].median(), sub["pl_eqt"].median(), sub["pl_orbper"].median()
            if r >= 6:
                name = "Hot Jupiters" if per < 10 else "Cool Giants"
                desc = "Massive gas giants dominating the high-radius end."
            elif r >= 2.0:
                name = "Hot Neptunes" if t > 900 else "Neptunian Worlds"
                desc = "Ice/gas-rich intermediate planets between super-Earths and giants."
            elif r >= 1.25:
                name = "Scorched Super-Earths" if t > 900 else "Temperate Super-Earths"
                desc = "Rocky or water-rich worlds bigger than Earth."
            else:
                name = "Rocky Terrans"
                desc = "Small Earth-sized rocky planets."
            used[name] = used.get(name, 0) + 1
            if used[name] > 1:
                name += f" ({used[name]})"
            out[int(c)] = {"name": name, "desc": desc}
        return out

    # ---------- helpers ----------
    def elbow(self, kmax=10):
        if "elbow" not in self._cache:
            rows = []
            for k in range(2, kmax + 1):
                Z = self.Z[:, :self.default_npc]
                m = KMeans(k, n_init=5, random_state=RANDOM_STATE).fit(Z)
                idx = np.random.RandomState(0).choice(len(Z), 2500, replace=False)
                rows.append({"k": k, "inertia": float(m.inertia_),
                             "silhouette": float(silhouette_score(Z[idx], m.labels_[idx])),
                             "davies_bouldin": float(davies_bouldin_score(Z, m.labels_))})
            best = max(rows, key=lambda r: r["silhouette"])["k"]
            self._cache["elbow"] = {"rows": rows, "best_k_silhouette": best}
        return self._cache["elbow"]

    def project(self, raw_vals):
        x = log_transform(np.array([raw_vals], dtype=float))
        return self.pca.transform(self.scaler.transform(x))[0]

    def nearest(self, z, n=5, exclude=None):
        d, i = self.nn.kneighbors(z.reshape(1, -1), n_neighbors=n + 1)
        out = [(int(j), float(dd)) for j, dd in zip(i[0], d[0]) if j != exclude]
        return out[:n]

    def assign(self, res, z):
        """Nearest-centroid assignment of a new point in PC space."""
        npc = res["npc"]
        best, bd = -1, 1e9
        for c, ctr in res["centers"].items():
            d = np.linalg.norm(z[:npc] - ctr)
            if d < bd:
                best, bd = c, d
        return best


@lru_cache(maxsize=1)
def get_engine():
    return Engine()


def perform_pca(scaled, n_components=None):          # kept for backward compatibility
    pca = PCA(n_components=n_components)
    return pca.fit_transform(scaled), pca


def perform_clustering(data, k=3):                   # kept for backward compatibility
    m = KMeans(k, n_init=10, random_state=RANDOM_STATE).fit(data)
    return m.labels_, m

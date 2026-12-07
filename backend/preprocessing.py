"""Loading, cleaning and scaling of the NASA Exoplanet Archive extract."""
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler

from config import DATA_PATH, FEATURES, OPTIONAL_COLS
from physics import add_derived


def load_raw():
    return pd.read_csv(DATA_PATH)


def data_quality(raw):
    miss = raw[FEATURES].isna().sum()
    return {
        "raw_rows": int(len(raw)),
        "missing_by_feature": {k: int(v) for k, v in miss.items()},
        "complete_rows": int(raw.dropna(subset=FEATURES).shape[0]),
    }


def load_data():
    """Returns (planets, raw). `planets` = complete, positive, de-duplicated rows
    with derived physical columns attached."""
    raw = load_raw()
    df = raw.dropna(subset=FEATURES).copy()
    df = df[(df[FEATURES] > 0).all(axis=1)]
    df = df.drop_duplicates("pl_name").reset_index(drop=True)
    df = add_derived(df)
    for c in OPTIONAL_COLS:
        if c in df.columns:
            df[c] = df[c].astype(object).where(df[c].notna(), None)
    return df, raw


def log_transform(values):
    """Orbital period, semi-major axis, mass etc. span many orders of magnitude,
    so we work in log10-space before standardising."""
    return np.log10(np.asarray(values, dtype=float))


def scale_data(planets):
    X = log_transform(planets[FEATURES].to_numpy(float))
    scaler = StandardScaler().fit(X)
    return scaler.transform(X), scaler, X

"""Derived physical quantities, planet taxonomy and an Earth Similarity Index."""
import numpy as np
import pandas as pd

EARTH = {"pl_rade": 1.0, "pl_bmasse": 1.0, "pl_eqt": 255.0}

PLANET_TYPES = ["Terran", "Super-Earth", "Neptune-like", "Gas Giant"]


def planet_type(radius):
    r = np.asarray(radius, dtype=float)
    return np.select([r < 1.25, r < 2.0, r < 6.0], PLANET_TYPES[:3], PLANET_TYPES[3])


def star_class(teff):
    t = np.asarray(teff, dtype=float)
    bins = [(30000, "O"), (10000, "B"), (7500, "A"), (6000, "F"), (5200, "G"), (3700, "K")]
    out = np.full(t.shape, "M", dtype=object)
    for lo, c in reversed(bins):
        out = np.where(t >= lo, c, out)
    return out


def density(r, m):           # g/cm^3
    return 5.514 * np.asarray(m) / np.asarray(r) ** 3


def gravity(r, m):           # m/s^2
    return 9.807 * np.asarray(m) / np.asarray(r) ** 2


def escape_velocity(r, m):   # km/s
    return 11.186 * np.sqrt(np.asarray(m) / np.asarray(r))


def _sim(x, x0, w):
    x = np.asarray(x, dtype=float)
    return (1 - np.abs(x - x0) / (x + x0)) ** w


def esi(r, m, teq):
    """Approximate Earth Similarity Index (Schulze-Makuch et al. 2011).
    Uses radius, density, escape velocity and equilibrium temperature (as a
    proxy for surface temperature). Returns a value in [0, 1]."""
    r, m, teq = (np.asarray(v, dtype=float) for v in (r, m, teq))
    parts = [
        _sim(r, 1.0, 0.57),
        _sim(density(r, m), 5.514, 0.32),
        _sim(escape_velocity(r, m), 11.186, 0.70),
        _sim(teq, 255.0, 5.58),
    ]
    return np.clip(np.prod(parts, axis=0) ** (1 / 4), 0, 1)


def temperature_class(teq):
    t = np.asarray(teq, dtype=float)
    return np.select(
        [t < 180, t < 320, t < 600, t < 1200],
        ["Frozen", "Temperate", "Warm", "Hot"], "Scorching")


def add_derived(df):
    df = df.copy()
    r, m, t = df["pl_rade"].values, df["pl_bmasse"].values, df["pl_eqt"].values
    df["density"] = density(r, m)
    df["gravity"] = gravity(r, m)
    df["escape_velocity"] = escape_velocity(r, m)
    df["esi"] = esi(r, m, t)
    df["planet_type"] = planet_type(r)
    df["temp_class"] = temperature_class(t)
    df["star_class"] = star_class(df["st_teff"].values)
    df["habitable_candidate"] = (t >= 180) & (t <= 320) & (r <= 2.5)
    return df


def describe_planet(p):
    """Human-readable one-paragraph summary of a planet record (dict)."""
    r, m, t = p["pl_rade"], p["pl_bmasse"], p["pl_eqt"]
    per, a = p["pl_orbper"], p["pl_orbsmax"]
    bits = [f"{p['pl_name']} is a {p['temp_class'].lower()} {p['planet_type']} world "
            f"about {r:.2f}× Earth's radius and {m:.1f}× its mass."]
    if p["planet_type"] == "Gas Giant" and per < 10:
        bits.append("Orbiting that close to its star makes it a classic *hot Jupiter*.")
    bits.append(f"It circles a {p['star_class']}-class star every {per:.2f} days at {a:.3f} AU, "
                f"with an equilibrium temperature near {t:.0f} K.")
    bits.append(f"Bulk density is ~{p['density']:.1f} g/cm³ "
                f"({'rocky/iron-rich' if p['density'] > 3.5 else 'volatile-rich or puffy'}).")
    if p["habitable_candidate"]:
        bits.append("Its size and temperature put it in the temperate habitable-zone candidate window.")
    return " ".join(bits)

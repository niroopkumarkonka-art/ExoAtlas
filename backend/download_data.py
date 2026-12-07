"""Download a fresh extract of the NASA Exoplanet Archive (pscomppars table).

Run from inside backend/:   python download_data.py
Extra columns (hostname, disc_year, discoverymethod, sy_dist) are optional;
if present, the dashboard shows a discovery timeline automatically.
"""
import pandas as pd

COLS = ("pl_name,hostname,disc_year,discoverymethod,sy_dist,"
        "pl_rade,pl_bmasse,pl_eqt,pl_orbper,pl_orbsmax,st_teff")
URL = ("https://exoplanetarchive.ipac.caltech.edu/TAP/sync?"
       f"query=select+{COLS}+from+pscomppars&format=csv")

print("Downloading NASA Exoplanet Archive data...")
try:
    df = pd.read_csv(URL)
    df.to_csv("data/exoplanets.csv", index=False)
    print("Saved data/exoplanets.csv")
    print("Total planets:", len(df))
    print("Columns:", list(df.columns))
except Exception as e:
    print("Download failed:", e)

"""Synthetic data generator for Parkinson's-like features.

Generates simple motor (tap speed, tremor_amplitude) and speech
features (jitter, shimmer) plus age and gender.
"""
import numpy as np
import pandas as pd


def generate(n=1000, seed=42):
    rng = np.random.RandomState(seed)
    # demographics
    age = rng.normal(60, 10, size=n).clip(30, 90)
    gender = rng.choice([0, 1], size=n)  # 0 female, 1 male

    # features: controls have lower tremor, faster taps, cleaner speech
    is_pd = rng.binomial(1, 0.3, size=n)

    tremor = rng.normal(1 + 2 * is_pd, 0.5, size=n).clip(0, None)
    tap_speed = rng.normal(5 - 1.5 * is_pd, 1.0, size=n).clip(0.5, None)
    tap_variability = rng.normal(0.5 + 1.0 * is_pd, 0.3, size=n).clip(0, None)

    jitter = rng.normal(0.5 + 0.8 * is_pd, 0.2, size=n).clip(0, None)
    shimmer = rng.normal(0.4 + 0.6 * is_pd, 0.15, size=n).clip(0, None)

    df = pd.DataFrame({
        "age": age,
        "gender": gender,
        "tremor": tremor,
        "tap_speed": tap_speed,
        "tap_variability": tap_variability,
        "jitter": jitter,
        "shimmer": shimmer,
        "label": is_pd,
    })
    return df


if __name__ == "__main__":
    df = generate(10)
    print(df.head())

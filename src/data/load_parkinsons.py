"""Load and preprocess the UCI Parkinson's Disease dataset.

The dataset contains voice measurements with these features:
- name - ASCII subject name and recording number
- MDVP:Fo(Hz) - Average vocal fundamental frequency
- MDVP:Fhi(Hz) - Maximum vocal fundamental frequency
- MDVP:Flo(Hz) - Minimum vocal fundamental frequency
- MDVP:Jitter(%),MDVP:Jitter(Abs),MDVP:RAP,MDVP:PPQ,Jitter:DDP - Several measures of variation in fundamental frequency
- MDVP:Shimmer,MDVP:Shimmer(dB),Shimmer:APQ3,Shimmer:APQ5,MDVP:APQ,Shimmer:DDA - Several measures of variation in amplitude
- NHR,HNR - Two measures of ratio of noise to tonal components in the voice
- status - Health status of the subject (1) - Parkinson's, (0) - healthy
- RPDE,D2 - Two nonlinear dynamical complexity measures
- DFA - Signal fractal scaling exponent
- spread1,spread2,PPE - Three nonlinear measures of fundamental frequency variation
"""
import pandas as pd
import numpy as np
from pathlib import Path

def load_raw_data():
    """Load the raw parkinsons.data file."""
    data_path = Path(__file__).resolve().parent.parent.parent / 'data' / 'raw' / 'parkinsons.data'
    df = pd.read_csv(data_path)
    return df

def preprocess_data():
    """Load and preprocess the Parkinson's dataset into features matching our model."""
    df = load_raw_data()
    
    # Extract key voice features that map well to our model's expected inputs
    features = pd.DataFrame({
        'name': df['name'],
        'status': df['status'],  # 1 for Parkinson's, 0 for healthy
        # Use actual voice measurements for jitter/shimmer
        'jitter': df['MDVP:Jitter(%)'],  # Fundamental frequency variation
        'shimmer': df['MDVP:Shimmer'],   # Amplitude variation
        
        # Derive proxy values for our other features
        # Higher shimmer/jitter often correlates with reduced motor control
        'tremor': (df['MDVP:Shimmer'] + df['MDVP:Jitter(%)']) / 2,
        
        # Use complexity measures as proxy for motor patterns
        # Normalize to reasonable ranges
        'tap_speed': 5 * (1 - df['spread1'] / df['spread1'].max()),  # Invert spread1 as higher spread might indicate slower/irregular taps
        'tap_variability': df['spread2'] / df['spread2'].max(),  # Use spread2 as variability measure
    })
    
    # Add demographic features (if we had them - using defaults for demo)
    features['age'] = 60  # Default age since original dataset doesn't include it
    features['gender'] = 1  # Default gender since original dataset doesn't include it
    
    # Save processed features
    out_path = Path(__file__).resolve().parent.parent.parent / 'data' / 'processed' / 'parkinsons_processed.csv'
    features.to_csv(out_path, index=False)
    
    # Return features needed for model
    X = features[['age', 'gender', 'tremor', 'tap_speed', 'tap_variability', 'jitter', 'shimmer']]
    y = features['status']
    
    return X, y

if __name__ == "__main__":
    # Test loading and preview the data
    X, y = preprocess_data()
    print("\nFeature statistics:")
    print(X.describe())
    print("\nClass distribution:")
    print(y.value_counts())
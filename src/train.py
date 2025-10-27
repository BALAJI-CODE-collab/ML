"""Train a model on the UCI Parkinson's dataset and save it."""
import os
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import classification_report, confusion_matrix
import matplotlib.pyplot as plt
import seaborn as sns

from data.load_parkinsons import preprocess_data


def main():
    out_dir = Path(__file__).resolve().parent.parent / "models"
    out_dir.mkdir(parents=True, exist_ok=True)

    print("Loading and preprocessing Parkinson's dataset...")
    X, y = preprocess_data()
    
    # Create train/test split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    clf = RandomForestClassifier(n_estimators=100, random_state=42)
    print("Training model...")
    clf.fit(X_train_scaled, y_train)

    # Evaluate
    print("\nFeature importances:")
    importances = pd.DataFrame({
        'feature': X.columns,
        'importance': clf.feature_importances_
    }).sort_values('importance', ascending=False)
    print(importances)

    # Make predictions
    preds = clf.predict(X_test_scaled)
    print("\nClassification Report:")
    print(classification_report(y_test, preds))

    # Plot confusion matrix
    cm = confusion_matrix(y_test, preds)
    plt.figure(figsize=(8, 6))
    sns.heatmap(cm, annot=True, fmt='d', cmap='Blues')
    plt.title('Confusion Matrix')
    plt.ylabel('True Label')
    plt.xlabel('Predicted Label')
    
    # Save confusion matrix plot
    plt.savefig(out_dir / 'confusion_matrix.png')
    plt.close()

    # Save model and scaler
    joblib.dump(clf, out_dir / "model.pkl")
    joblib.dump(scaler, out_dir / "scaler.pkl")
    print(f"Saved model and scaler to {out_dir}")
    print(f"Saved confusion matrix plot to {out_dir}/confusion_matrix.png")


if __name__ == "__main__":
    main()

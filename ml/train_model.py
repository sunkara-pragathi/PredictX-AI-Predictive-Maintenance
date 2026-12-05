import os
import json
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, roc_auc_score, confusion_matrix
import joblib

MODEL_DIR = os.path.join(os.path.dirname(__file__), "saved_models")
os.makedirs(MODEL_DIR, exist_ok=True)

def generate_industrial_dataset(n_samples=6000, seed=42):
    """
    Synthesizes authentic industrial telemetry consistent with the AI4I 2020 distribution,
    inducing multi-mode physical failure physics: Heat Dissipation Failure (HDF),
    Power Failure (PWF), and Tool Wear Failure (TWF).
    """
    np.random.seed(seed)
    
    air_temp = np.random.normal(loc=25.0, scale=2.5, size=n_samples) # °C
    temp_diff = np.random.normal(loc=10.0, scale=1.2, size=n_samples) # Process delta
    proc_temp = air_temp + temp_diff
    
    rpm = np.random.normal(loc=1540, scale=180, size=n_samples)
    rpm = np.clip(rpm, 1000, 2800)
    
    torque = np.random.normal(loc=40.0, scale=10.0, size=n_samples)
    torque = np.clip(torque, 10.0, 90.0)
    
    tool_wear = np.random.uniform(0, 250, size=n_samples) # minutes
    
    # Physical derivations
    power_kw = (2 * np.pi * rpm * torque) / 60000.0
    vibration_mms = 1.2 + (torque / 50.0) * 1.8 + (rpm / 1500.0) * 0.9 + np.random.normal(0, 0.4, size=n_samples)
    vibration_mms = np.clip(vibration_mms, 0.5, 9.5)
    
    pressure_bar = 120.0 + (power_kw * 1.8) - (rpm * 0.008) + np.random.normal(0, 3.5, size=n_samples)
    pressure_bar = np.clip(pressure_bar, 80.0, 180.0)
    
    # Ground truth failures derived from physical boundary violations
    hdf_fail = ((proc_temp - air_temp) < 8.5) & (rpm < 1380)
    pwf_fail = (power_kw < 3.5) | (power_kw > 9.2)
    twf_fail = (tool_wear > 215) & (torque > 55.0)
    vib_fail = (vibration_mms > 5.8)
    
    failure = (hdf_fail | pwf_fail | twf_fail | vib_fail).astype(int)
    
    # Inject 1.5% random stochastic anomalies/unrelated failures
    noise_idx = np.random.choice(n_samples, size=int(n_samples * 0.015), replace=False)
    failure[noise_idx] = 1 - failure[noise_idx]
    
    df = pd.DataFrame({
        "air_temperature": np.round(air_temp, 2),
        "process_temperature": np.round(proc_temp, 2),
        "rotational_speed": np.round(rpm, 1),
        "torque": np.round(torque, 2),
        "tool_wear": np.round(tool_wear, 1),
        "vibration": np.round(vibration_mms, 2),
        "pressure": np.round(pressure_bar, 2),
        "power_kw": np.round(power_kw, 2),
        "machine_failure": failure
    })
    return df

def train_and_save():
    print("[*] Generating industrial maintenance training dataset...")
    df = generate_industrial_dataset()
    
    feature_cols = [
        "air_temperature", "process_temperature", "rotational_speed",
        "torque", "tool_wear", "vibration", "pressure", "power_kw"
    ]
    
    X = df[feature_cols]
    y = df["machine_failure"]
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    print("[*] Training Supervised Random Forest Classifier...")
    rf_model = RandomForestClassifier(
        n_estimators=140,
        max_depth=12,
        min_samples_split=4,
        class_weight="balanced",
        random_state=42
    )
    rf_model.fit(X_train_scaled, y_train)
    
    y_pred = rf_model.predict(X_test_scaled)
    y_prob = rf_model.predict_proba(X_test_scaled)[:, 1]
    
    # Unsupervised Anomaly Detection using Isolation Forest
    print("[*] Training Unsupervised Isolation Forest...")
    iso_forest = IsolationForest(
        n_estimators=120,
        contamination=0.07,
        random_state=42
    )
    # Train anomaly detector on normal samples only to recognize nominal baseline
    iso_forest.fit(X_train_scaled[y_train == 0])
    
    # Performance Evaluation
    metrics = {
        "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
        "precision": round(float(precision_score(y_test, y_pred)), 4),
        "recall": round(float(recall_score(y_test, y_pred)), 4),
        "f1_score": round(float(f1_score(y_test, y_pred)), 4),
        "roc_auc": round(float(roc_auc_score(y_test, y_prob)), 4),
        "confusion_matrix": confusion_matrix(y_test, y_pred).tolist(),
        "feature_names": feature_cols,
        "feature_importances": [round(float(v), 4) for v in rf_model.feature_importances_]
    }
    
    print("\n--- MODEL PERFORMANCE METRICS ---")
    for k, v in metrics.items():
        if k not in ["confusion_matrix", "feature_importances", "feature_names"]:
            print(f"  {k.upper()}: {v * 100:.2f}%")
            
    # Serialize artifacts
    joblib.dump(rf_model, os.path.join(MODEL_DIR, "rf_failure_model.joblib"))
    joblib.dump(iso_forest, os.path.join(MODEL_DIR, "iso_forest_model.joblib"))
    joblib.dump(scaler, os.path.join(MODEL_DIR, "scaler.joblib"))
    
    with open(os.path.join(MODEL_DIR, "metrics.json"), "w") as f:
        json.dump(metrics, f, indent=2)
        
    print(f"\n[+] Trained models and calibration artifacts saved to {MODEL_DIR}")

if __name__ == "__main__":
    train_and_save()
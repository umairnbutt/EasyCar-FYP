"""Generate synthetic training dataset for ML models."""
import numpy as np
import pandas as pd
import os

def generate_dataset(n_samples=5000):
    np.random.seed(42)
    data = {
        'avg_engine_temp': np.random.normal(88, 12, n_samples).clip(60, 130),
        'max_engine_temp': np.random.normal(95, 15, n_samples).clip(65, 140),
        'avg_rpm': np.random.normal(2500, 800, n_samples).clip(600, 7000),
        'rpm_spike_count': np.random.poisson(2, n_samples).clip(0, 20),
        'fuel_level_avg': np.random.normal(50, 20, n_samples).clip(2, 100),
        'dtc_count': np.random.poisson(1.5, n_samples).clip(0, 15),
        'critical_dtc_count': np.random.poisson(0.3, n_samples).clip(0, 8),
        'vehicle_age': np.random.randint(0, 20, n_samples),
        'mileage': np.random.exponential(50000, n_samples).clip(0, 300000).astype(int),
        'idle_ratio': np.random.beta(2, 5, n_samples).clip(0, 1),
        'harsh_acceleration_score': np.random.beta(1.5, 8, n_samples).clip(0, 1),
    }
    df = pd.DataFrame(data)

    # Generate risk_level target (0=low, 1=medium, 2=high)
    risk_score = (
        (df['avg_engine_temp'] - 85) * 0.3 +
        (df['avg_rpm'] - 2000) * 0.01 +
        df['dtc_count'] * 5 +
        df['critical_dtc_count'] * 15 +
        df['rpm_spike_count'] * 3 +
        (100 - df['fuel_level_avg']) * 0.2 +
        df['vehicle_age'] * 1.5 +
        df['mileage'] / 20000 +
        df['harsh_acceleration_score'] * 20 +
        np.random.normal(0, 5, n_samples)
    )
    df['risk_level'] = pd.cut(risk_score, bins=[-np.inf, 15, 35, np.inf], labels=[0, 1, 2]).astype(int)

    # Generate failure component target (0-4)
    failure_score = np.column_stack([
        df['avg_engine_temp'] * 0.5 + df['avg_rpm'] * 0.01 + np.random.normal(0, 5, n_samples),
        df['max_engine_temp'] * 0.8 + (100 - df['fuel_level_avg']) * 0.1 + np.random.normal(0, 5, n_samples),
        (100 - df['fuel_level_avg']) * 0.5 + df['dtc_count'] * 2 + np.random.normal(0, 5, n_samples),
        df['rpm_spike_count'] * 5 + df['harsh_acceleration_score'] * 30 + np.random.normal(0, 5, n_samples),
        df['mileage'] / 10000 + df['vehicle_age'] * 3 + np.random.normal(0, 5, n_samples),
    ])
    df['failure_component'] = failure_score.argmax(axis=1)

    # Generate health score target (0-100)
    df['health_score'] = (
        100 -
        (df['avg_engine_temp'] - 85).clip(0) * 0.8 -
        df['dtc_count'] * 4 -
        df['critical_dtc_count'] * 10 -
        df['rpm_spike_count'] * 2 -
        df['vehicle_age'] * 1.2 -
        df['mileage'] / 15000 -
        df['harsh_acceleration_score'] * 15 -
        (15 - df['fuel_level_avg']).clip(0) * 0.5 +
        np.random.normal(0, 3, n_samples)
    ).clip(0, 100).round(1)

    # Generate maintenance_required
    df['maintenance_required'] = ((df['risk_level'] >= 1) & (df['health_score'] < 70)) | (df['critical_dtc_count'] > 1)

    save_path = os.path.join(os.path.dirname(__file__), '..', 'datasets', 'training_data.csv')
    os.makedirs(os.path.dirname(save_path), exist_ok=True)
    df.to_csv(save_path, index=False)
    print(f"Dataset generated: {n_samples} samples saved to {save_path}")
    return df

if __name__ == '__main__':
    generate_dataset()

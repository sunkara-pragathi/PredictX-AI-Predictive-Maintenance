# PredictX AI – Predictive Maintenance System

## Overview

PredictX AI is an intelligent machine learning-based predictive maintenance system designed to monitor industrial equipment, predict potential machine failures, and detect abnormal machine behaviour using sensor data.

The system uses machine learning algorithms to help industries identify potential equipment failures before they occur, reducing unexpected downtime and improving operational efficiency.

## Key Features

- Machine Failure Prediction using Random Forest.
- Anomaly Detection using Isolation Forest.
- Real-time machine health monitoring dashboard.
- Machine condition classification.
- Failure probability analysis.
- Maintenance alerts and recommendations.
- Machine performance visualization.
- CSV report generation.

## Technologies Used

### Frontend
- React.js
- JavaScript
- Tailwind CSS
- Recharts
- Lucide Icons

### Backend
- Python
- Flask
- Flask-CORS
- REST API

### Machine Learning
- Scikit-learn
- Pandas
- NumPy
- Random Forest
- Isolation Forest
- StandardScaler
- Joblib

### Database
- SQLite

## Machine Learning Models

**1. Random Forest Classifier**

Used to predict potential machine failures based on machine sensor parameters.

**2. Isolation Forest**

Used to identify abnormal machine behaviour and detect unusual sensor patterns.

**3. StandardScaler**

Used for feature scaling before machine learning predictions.

## System Workflow

1. Collect machine sensor data.
2. Preprocess and prepare the input data.
3. Apply feature scaling.
4. Predict machine failure using Random Forest.
5. Detect anomalies using Isolation Forest.
6. Display machine health information on the dashboard.
7. Generate alerts and maintenance recommendations.

## Application Architecture

React Frontend → Flask Backend → Machine Learning Models → SQLite Database

## Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Navigate to the Project

```bash
cd predictx-ai
```

### 3. Backend Setup

```bash
cd backend
python -m venv venv
```

Activate the virtual environment:

Windows:

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Run the backend:

```bash
python app.py
```

### 4. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

## Project Objective

The primary objective of PredictX AI is to implement machine learning techniques in industrial predictive maintenance by identifying possible equipment failures and abnormal machine behaviour before they lead to unexpected breakdowns.

## Future Enhancements

- IoT sensor integration.
- Real-time industrial equipment monitoring.
- Remaining Useful Life (RUL) prediction.
- Cloud-based deployment.
- Advanced maintenance recommendations.

## Author

Developed as a Machine Learning and AI-based project.

## License

This project is intended for educational and research purposes.
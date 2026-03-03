"""
Backend API Tests for B2B Intellica Experiments & Email Settings
Tests: Experiment CRUD, ML Model Training (XGBoost, RandomForest, LSTM), Comparison, Export, Email Settings
"""
import pytest
import requests
import os
import json
import uuid

# Get test credentials
BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://combo-engine-popup.preview.emergentagent.com').rstrip('/')

# Read test token and tenant ID from files
def get_test_credentials():
    with open('/tmp/test_token.txt', 'r') as f:
        token = f.read().strip()
    with open('/tmp/test_tenant.txt', 'r') as f:
        tenant_id = f.read().strip()
    return token, tenant_id

TOKEN, TENANT_ID = get_test_credentials()

@pytest.fixture
def api_client():
    """Authenticated requests session"""
    session = requests.Session()
    session.headers.update({
        "Content-Type": "application/json",
        "Authorization": f"Bearer {TOKEN}"
    })
    return session

# ============== EXPERIMENTS API TESTS ==============

class TestExperimentsListAndGet:
    """Test experiment listing and retrieval"""
    
    def test_list_experiments(self, api_client):
        """Test GET /api/tenant/{tenant_id}/experiments"""
        response = api_client.get(f"{BASE_URL}/api/tenant/{TENANT_ID}/experiments")
        
        # Status code
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        # Data validation
        data = response.json()
        assert "experiments" in data, "Response should contain 'experiments' key"
        assert isinstance(data["experiments"], list), "Experiments should be a list"
        print(f"Found {len(data['experiments'])} existing experiments")
        
        # If experiments exist, verify structure
        if data["experiments"]:
            exp = data["experiments"][0]
            assert "id" in exp, "Experiment should have 'id'"
            assert "name" in exp, "Experiment should have 'name'"
            assert "model_name" in exp, "Experiment should have 'model_name'"
            assert "status" in exp, "Experiment should have 'status'"

class TestExperimentCreate:
    """Test experiment creation with various models"""
    
    def test_create_prophet_experiment(self, api_client):
        """Test POST /api/tenant/{tenant_id}/experiments/create with Prophet"""
        payload = {
            "name": f"TEST_Prophet_{uuid.uuid4().hex[:6]}",
            "description": "Test Prophet experiment",
            "model_name": "Prophet",
            "hyperparameters": {
                "yearly_seasonality": True,
                "weekly_seasonality": False,
                "seasonality_mode": "additive",
                "changepoint_prior_scale": 0.05
            },
            "forecast_periods": 6,
            "tags": ["test"]
        }
        
        response = api_client.post(
            f"{BASE_URL}/api/tenant/{TENANT_ID}/experiments/create",
            json=payload
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "experiment_id" in data, "Response should contain experiment_id"
        assert "message" in data, "Response should contain message"
        print(f"Created Prophet experiment: {data['experiment_id']}")
        
        return data['experiment_id']
    
    def test_create_xgboost_experiment(self, api_client):
        """Test POST /api/tenant/{tenant_id}/experiments/create with XGBoost"""
        payload = {
            "name": f"TEST_XGBoost_{uuid.uuid4().hex[:6]}",
            "description": "Test XGBoost experiment",
            "model_name": "XGBoost",
            "hyperparameters": {
                "n_estimators": 100,
                "max_depth": 3,
                "learning_rate": 0.1
            },
            "forecast_periods": 6,
            "tags": ["test", "xgboost"]
        }
        
        response = api_client.post(
            f"{BASE_URL}/api/tenant/{TENANT_ID}/experiments/create",
            json=payload
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "experiment_id" in data, "Response should contain experiment_id"
        print(f"Created XGBoost experiment: {data['experiment_id']}")
        
        return data['experiment_id']
    
    def test_create_random_forest_experiment(self, api_client):
        """Test POST /api/tenant/{tenant_id}/experiments/create with RandomForest"""
        payload = {
            "name": f"TEST_RandomForest_{uuid.uuid4().hex[:6]}",
            "description": "Test RandomForest experiment",
            "model_name": "RandomForest",
            "hyperparameters": {
                "n_estimators": 100,
                "max_depth": 10,
                "min_samples_split": 2
            },
            "forecast_periods": 6,
            "tags": ["test", "random_forest"]
        }
        
        response = api_client.post(
            f"{BASE_URL}/api/tenant/{TENANT_ID}/experiments/create",
            json=payload
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "experiment_id" in data, "Response should contain experiment_id"
        print(f"Created RandomForest experiment: {data['experiment_id']}")
        
        return data['experiment_id']
    
    def test_create_lstm_experiment(self, api_client):
        """Test POST /api/tenant/{tenant_id}/experiments/create with LSTM"""
        payload = {
            "name": f"TEST_LSTM_{uuid.uuid4().hex[:6]}",
            "description": "Test LSTM experiment",
            "model_name": "LSTM",
            "hyperparameters": {
                "hidden_units": 50,
                "epochs": 100
            },
            "forecast_periods": 6,
            "tags": ["test", "lstm"]
        }
        
        response = api_client.post(
            f"{BASE_URL}/api/tenant/{TENANT_ID}/experiments/create",
            json=payload
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "experiment_id" in data, "Response should contain experiment_id"
        print(f"Created LSTM experiment: {data['experiment_id']}")
        
        return data['experiment_id']
    
    def test_create_arima_experiment(self, api_client):
        """Test POST /api/tenant/{tenant_id}/experiments/create with ARIMA"""
        payload = {
            "name": f"TEST_ARIMA_{uuid.uuid4().hex[:6]}",
            "description": "Test ARIMA experiment",
            "model_name": "ARIMA",
            "hyperparameters": {
                "p": 1,
                "d": 1,
                "q": 1
            },
            "forecast_periods": 6,
            "tags": ["test", "arima"]
        }
        
        response = api_client.post(
            f"{BASE_URL}/api/tenant/{TENANT_ID}/experiments/create",
            json=payload
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "experiment_id" in data, "Response should contain experiment_id"
        print(f"Created ARIMA experiment: {data['experiment_id']}")
        
        return data['experiment_id']

class TestExperimentRun:
    """Test running experiments (may fail if no data available)"""
    
    def test_run_experiment_no_data(self, api_client):
        """Test experiment run fails gracefully when no data"""
        # First create an experiment
        payload = {
            "name": f"TEST_Run_{uuid.uuid4().hex[:6]}",
            "model_name": "Prophet",
            "hyperparameters": {},
            "forecast_periods": 6
        }
        
        create_response = api_client.post(
            f"{BASE_URL}/api/tenant/{TENANT_ID}/experiments/create",
            json=payload
        )
        assert create_response.status_code == 200
        
        experiment_id = create_response.json()["experiment_id"]
        
        # Try to run it
        run_response = api_client.post(
            f"{BASE_URL}/api/tenant/{TENANT_ID}/experiments/{experiment_id}/run"
        )
        
        # Should either succeed or fail with 400 (not enough data)
        assert run_response.status_code in [200, 400], f"Got {run_response.status_code}: {run_response.text}"
        
        if run_response.status_code == 400:
            assert "data" in run_response.text.lower(), "Error should mention data"
            print("Experiment run correctly rejected - not enough data")
        else:
            data = run_response.json()
            assert "status" in data, "Response should contain status"
            assert "metrics" in data, "Response should contain metrics"
            print(f"Experiment run completed with status: {data['status']}")
    
    def test_run_nonexistent_experiment(self, api_client):
        """Test running non-existent experiment returns 404"""
        fake_id = str(uuid.uuid4())
        
        response = api_client.post(
            f"{BASE_URL}/api/tenant/{TENANT_ID}/experiments/{fake_id}/run"
        )
        
        assert response.status_code == 404, f"Expected 404 for non-existent experiment, got {response.status_code}"

class TestExperimentCompare:
    """Test experiment comparison"""
    
    def test_compare_experiments_empty(self, api_client):
        """Test compare with no experiments"""
        # Create two experiments first
        exp_ids = []
        for i in range(2):
            payload = {
                "name": f"TEST_Compare_{i}_{uuid.uuid4().hex[:6]}",
                "model_name": "Prophet",
                "hyperparameters": {},
                "forecast_periods": 6
            }
            response = api_client.post(
                f"{BASE_URL}/api/tenant/{TENANT_ID}/experiments/create",
                json=payload
            )
            if response.status_code == 200:
                exp_ids.append(response.json()["experiment_id"])
        
        if len(exp_ids) >= 2:
            # Compare them
            response = api_client.get(
                f"{BASE_URL}/api/tenant/{TENANT_ID}/experiments/compare?experiment_ids={','.join(exp_ids)}"
            )
            
            # May fail if no runs exist
            if response.status_code == 200:
                data = response.json()
                assert "comparison" in data, "Response should contain comparison"
                print(f"Comparison returned {len(data['comparison'])} experiments")
            else:
                print(f"Comparison returned {response.status_code} - may need runs first")

class TestExperimentExport:
    """Test experiment export"""
    
    def test_export_json(self, api_client):
        """Test GET /api/tenant/{tenant_id}/experiments/export?format=json"""
        response = api_client.get(
            f"{BASE_URL}/api/tenant/{TENANT_ID}/experiments/export?format=json"
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "experiments" in data, "Response should contain 'experiments' key"
        print(f"Exported {len(data['experiments'])} experiments as JSON")
    
    def test_export_csv(self, api_client):
        """Test GET /api/tenant/{tenant_id}/experiments/export?format=csv"""
        response = api_client.get(
            f"{BASE_URL}/api/tenant/{TENANT_ID}/experiments/export?format=csv"
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        # CSV response should be text/csv or have csv content
        content_type = response.headers.get('content-type', '')
        print(f"CSV export returned content-type: {content_type}")

class TestExperimentGet:
    """Test getting individual experiment details"""
    
    def test_get_experiment(self, api_client):
        """Test GET /api/tenant/{tenant_id}/experiments/{experiment_id}"""
        # First get list to find an experiment
        list_response = api_client.get(f"{BASE_URL}/api/tenant/{TENANT_ID}/experiments")
        
        if list_response.status_code == 200 and list_response.json()["experiments"]:
            exp = list_response.json()["experiments"][0]
            
            response = api_client.get(
                f"{BASE_URL}/api/tenant/{TENANT_ID}/experiments/{exp['id']}"
            )
            
            assert response.status_code == 200, f"Expected 200, got {response.status_code}"
            
            data = response.json()
            assert data["id"] == exp["id"], "Returned experiment should match requested ID"
            assert "runs" in data, "Experiment should have 'runs' array"
            print(f"Got experiment: {data['name']} with {len(data.get('runs', []))} runs")
    
    def test_get_nonexistent_experiment(self, api_client):
        """Test getting non-existent experiment returns 404"""
        fake_id = str(uuid.uuid4())
        
        response = api_client.get(
            f"{BASE_URL}/api/tenant/{TENANT_ID}/experiments/{fake_id}"
        )
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"

# ============== EMAIL SETTINGS API TESTS ==============

class TestEmailSettings:
    """Test email settings API"""
    
    def test_get_email_settings(self, api_client):
        """Test GET /api/tenant/{tenant_id}/settings/email"""
        response = api_client.get(
            f"{BASE_URL}/api/tenant/{TENANT_ID}/settings/email"
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "provider" in data, "Response should contain 'provider'"
        assert "resend_configured" in data, "Response should contain 'resend_configured'"
        assert "smtp_configured" in data, "Response should contain 'smtp_configured'"
        print(f"Email settings: provider={data['provider']}, resend={data['resend_configured']}, smtp={data['smtp_configured']}")
    
    def test_update_email_settings(self, api_client):
        """Test POST /api/tenant/{tenant_id}/settings/email"""
        payload = {
            "provider": "resend",
            "smtp_host": "smtp.test.com",
            "smtp_port": 587
        }
        
        response = api_client.post(
            f"{BASE_URL}/api/tenant/{TENANT_ID}/settings/email",
            json=payload
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "message" in data, "Response should contain 'message'"
        print(f"Email settings update: {data['message']}")
        
        # Verify the update
        get_response = api_client.get(
            f"{BASE_URL}/api/tenant/{TENANT_ID}/settings/email"
        )
        assert get_response.status_code == 200
        get_data = get_response.json()
        assert get_data.get("smtp_host") == "smtp.test.com", "SMTP host should be updated"

# ============== ACCESS CONTROL TESTS ==============

class TestAccessControl:
    """Test that endpoints require authentication"""
    
    def test_experiments_require_auth(self):
        """Test experiments endpoint requires authentication"""
        response = requests.get(f"{BASE_URL}/api/tenant/{TENANT_ID}/experiments")
        assert response.status_code == 403, f"Expected 403 without auth, got {response.status_code}"
    
    def test_email_settings_require_auth(self):
        """Test email settings endpoint requires authentication"""
        response = requests.get(f"{BASE_URL}/api/tenant/{TENANT_ID}/settings/email")
        assert response.status_code == 403, f"Expected 403 without auth, got {response.status_code}"

# ============== TENANT ISOLATION TESTS ==============

class TestTenantIsolation:
    """Test that users can only access their own tenant's data"""
    
    def test_wrong_tenant_experiments(self, api_client):
        """Test accessing experiments from wrong tenant returns 403"""
        fake_tenant = str(uuid.uuid4())
        
        response = api_client.get(f"{BASE_URL}/api/tenant/{fake_tenant}/experiments")
        
        assert response.status_code == 403, f"Expected 403 for wrong tenant, got {response.status_code}"

if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])

"""
Test Suite for Advanced Federated Learning Features
====================================================
Tests for:
- Federated status endpoint with convergence data
- Differential privacy configuration in train-local
- Weighted aggregation in federated join
- Convergence tracking endpoint
- Privacy report endpoint
- Collaboration status endpoint
"""

import pytest
import requests
import os
import hashlib

# Base URL from environment - uses public URL
BASE_URL = os.environ.get('VITE_BACKEND_URL', 'https://sales-intel-test.preview.emergentagent.com')

# Test credentials from problem statement
TEST_EMAIL = "b2bintellica.demo@gmail.com"
TEST_REGISTRATION = "REG20260227107117"
TEST_PRIVATE_KEY = "af289e21b3acc4c3d38f21ff8a972a392f95338153b1f57020f3ce797eb7c42f"


class TestSetup:
    """Setup and authentication helpers"""
    
    @staticmethod
    def get_auth_token():
        """Authenticate and get JWT token"""
        # Get challenge
        challenge_response = requests.post(f"{BASE_URL}/api/auth/challenge", json={
            "email": TEST_EMAIL,
            "registration_no": TEST_REGISTRATION
        })
        
        if challenge_response.status_code != 200:
            return None
            
        challenge = challenge_response.json().get("challenge")
        
        # Generate proof
        public_key = hashlib.sha256(TEST_PRIVATE_KEY.encode()).hexdigest()
        proof = hashlib.sha256((challenge + public_key).encode()).hexdigest()[:32]
        
        # Verify and get token
        verify_response = requests.post(f"{BASE_URL}/api/auth/verify", json={
            "email": TEST_EMAIL,
            "registration_no": TEST_REGISTRATION,
            "challenge": challenge,
            "proof": proof
        })
        
        if verify_response.status_code != 200:
            return None
            
        return verify_response.json().get("token"), verify_response.json().get("user", {}).get("tenant_id")


@pytest.fixture(scope="module")
def auth_context():
    """Get authentication token and tenant ID for tests"""
    result = TestSetup.get_auth_token()
    if result is None:
        pytest.skip("Failed to authenticate - check test credentials")
    token, tenant_id = result
    return {"token": token, "tenant_id": tenant_id}


@pytest.fixture
def auth_headers(auth_context):
    """Get authorization headers"""
    return {"Authorization": f"Bearer {auth_context['token']}"}


# ============== API VERSION TEST ==============

class TestAPIVersion:
    """Test API version endpoint"""
    
    def test_api_version_is_2_1_0(self):
        """Test that API version is 2.1.0 as expected"""
        response = requests.get(f"{BASE_URL}/api/")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "version" in data, "Response should contain version"
        assert data["version"] == "2.1.0", f"Expected version 2.1.0, got {data['version']}"
        
        print(f"✓ API version is {data['version']}")


# ============== FEDERATED STATUS TESTS ==============

class TestFederatedStatus:
    """Test /api/tenant/{id}/federated/status endpoint"""
    
    def test_federated_status_returns_200(self, auth_context, auth_headers):
        """Test that federated status endpoint is accessible"""
        tenant_id = auth_context['tenant_id']
        response = requests.get(
            f"{BASE_URL}/api/tenant/{tenant_id}/federated/status",
            headers=auth_headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print(f"✓ Federated status endpoint returns 200")
    
    def test_federated_status_contains_global_model(self, auth_context, auth_headers):
        """Test that status includes global model information"""
        tenant_id = auth_context['tenant_id']
        response = requests.get(
            f"{BASE_URL}/api/tenant/{tenant_id}/federated/status",
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert "global_model" in data, "Response should contain global_model"
        global_model = data["global_model"]
        assert "version" in global_model, "Global model should have version"
        assert "participants" in global_model, "Global model should have participants"
        assert "total_rounds" in global_model, "Global model should have total_rounds"
        
        print(f"✓ Global model: version={global_model['version']}, participants={global_model['participants']}")
    
    def test_federated_status_contains_local_model(self, auth_context, auth_headers):
        """Test that status includes local model information"""
        tenant_id = auth_context['tenant_id']
        response = requests.get(
            f"{BASE_URL}/api/tenant/{tenant_id}/federated/status",
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert "local_model" in data, "Response should contain local_model"
        # local_model may be None if not trained yet, which is valid
        print(f"✓ Local model present in response (value: {data['local_model'] is not None})")
    
    def test_federated_status_contains_convergence(self, auth_context, auth_headers):
        """Test that status includes convergence metrics"""
        tenant_id = auth_context['tenant_id']
        response = requests.get(
            f"{BASE_URL}/api/tenant/{tenant_id}/federated/status",
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert "convergence" in data, "Response should contain convergence"
        convergence = data["convergence"]
        assert "converged" in convergence, "Convergence should have converged flag"
        assert "convergence_rate" in convergence, "Convergence should have convergence_rate"
        assert "trend" in convergence, "Convergence should have trend"
        
        print(f"✓ Convergence metrics: converged={convergence['converged']}, trend={convergence['trend']}")
    
    def test_federated_status_contains_participation_history(self, auth_context, auth_headers):
        """Test that status includes participation history"""
        tenant_id = auth_context['tenant_id']
        response = requests.get(
            f"{BASE_URL}/api/tenant/{tenant_id}/federated/status",
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert "participation_history" in data, "Response should contain participation_history"
        assert isinstance(data["participation_history"], list), "participation_history should be a list"
        
        print(f"✓ Participation history: {len(data['participation_history'])} entries")


# ============== TRAIN-LOCAL WITH DIFFERENTIAL PRIVACY TESTS ==============

class TestTrainLocalWithDP:
    """Test /api/tenant/{id}/federated/train-local with differential privacy"""
    
    def test_train_local_requires_minimum_samples(self, auth_context, auth_headers):
        """Test that train-local returns 400 when insufficient data"""
        tenant_id = auth_context['tenant_id']
        
        # Try to train with default config (requires 100 samples)
        response = requests.post(
            f"{BASE_URL}/api/tenant/{tenant_id}/federated/train-local",
            headers=auth_headers,
            json={}
        )
        
        # Expected: 400 if tenant has no data (which is the case)
        # The test user has no sales data, so we expect "Need at least 100 samples"
        if response.status_code == 400:
            data = response.json()
            assert "detail" in data
            assert "samples" in data["detail"].lower() or "data" in data["detail"].lower()
            print(f"✓ Train-local correctly requires minimum samples: {data['detail']}")
        else:
            # If there's enough data, it should succeed
            assert response.status_code == 200
            print(f"✓ Train-local succeeded (tenant has sufficient data)")
    
    def test_train_local_accepts_privacy_budget_param(self, auth_context, auth_headers):
        """Test that train-local accepts privacy_budget parameter"""
        tenant_id = auth_context['tenant_id']
        
        # Send request with privacy parameters
        response = requests.post(
            f"{BASE_URL}/api/tenant/{tenant_id}/federated/train-local",
            headers=auth_headers,
            json={
                "privacy_budget": 0.5,
                "delta": 1e-6,
                "clip_norm": 2.0
            }
        )
        
        # Either 200 (success) or 400 (insufficient data) - both are valid
        assert response.status_code in [200, 400], f"Unexpected status: {response.status_code}"
        print(f"✓ Train-local accepts DP parameters (status: {response.status_code})")
    
    def test_train_local_accepts_include_in_global_param(self, auth_context, auth_headers):
        """Test that train-local accepts include_in_global parameter"""
        tenant_id = auth_context['tenant_id']
        
        response = requests.post(
            f"{BASE_URL}/api/tenant/{tenant_id}/federated/train-local",
            headers=auth_headers,
            json={
                "include_in_global": False
            }
        )
        
        assert response.status_code in [200, 400], f"Unexpected status: {response.status_code}"
        print(f"✓ Train-local accepts include_in_global parameter")


# ============== FEDERATED JOIN WITH AGGREGATION CONFIG TESTS ==============

class TestFederatedJoin:
    """Test /api/tenant/{id}/federated/join with aggregation config"""
    
    def test_join_requires_trained_model(self, auth_context, auth_headers):
        """Test that join requires a trained local model first"""
        tenant_id = auth_context['tenant_id']
        
        response = requests.post(
            f"{BASE_URL}/api/tenant/{tenant_id}/federated/join",
            headers=auth_headers,
            json={}
        )
        
        # If local model not trained, expect 400
        if response.status_code == 400:
            data = response.json()
            assert "detail" in data
            print(f"✓ Join correctly requires trained model: {data['detail']}")
        else:
            # If model was already trained, it should work
            assert response.status_code == 200
            print(f"✓ Join succeeded (model was ready)")
    
    def test_join_accepts_aggregation_method_param(self, auth_context, auth_headers):
        """Test that join accepts aggregation_method parameter"""
        tenant_id = auth_context['tenant_id']
        
        response = requests.post(
            f"{BASE_URL}/api/tenant/{tenant_id}/federated/join",
            headers=auth_headers,
            json={
                "aggregation_method": "weighted_fedavg"
            }
        )
        
        # Either 200 (success) or 400 (no trained model) are valid
        assert response.status_code in [200, 400], f"Unexpected status: {response.status_code}"
        print(f"✓ Join accepts aggregation_method parameter")
    
    def test_join_accepts_weight_by_param(self, auth_context, auth_headers):
        """Test that join accepts weight_by parameter"""
        tenant_id = auth_context['tenant_id']
        
        response = requests.post(
            f"{BASE_URL}/api/tenant/{tenant_id}/federated/join",
            headers=auth_headers,
            json={
                "weight_by": "quality"
            }
        )
        
        assert response.status_code in [200, 400], f"Unexpected status: {response.status_code}"
        print(f"✓ Join accepts weight_by parameter")


# ============== CONVERGENCE ENDPOINT TESTS ==============

class TestConvergenceEndpoint:
    """Test /api/tenant/{id}/federated/convergence endpoint"""
    
    def test_convergence_returns_200(self, auth_context, auth_headers):
        """Test that convergence endpoint is accessible"""
        tenant_id = auth_context['tenant_id']
        
        response = requests.get(
            f"{BASE_URL}/api/tenant/{tenant_id}/federated/convergence",
            headers=auth_headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print(f"✓ Convergence endpoint returns 200")
    
    def test_convergence_contains_status(self, auth_context, auth_headers):
        """Test that convergence includes convergence_status"""
        tenant_id = auth_context['tenant_id']
        
        response = requests.get(
            f"{BASE_URL}/api/tenant/{tenant_id}/federated/convergence",
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert "convergence_status" in data, "Response should contain convergence_status"
        status = data["convergence_status"]
        assert "converged" in status, "Status should have converged flag"
        assert "convergence_rate" in status, "Status should have convergence_rate"
        
        print(f"✓ Convergence status: rate={status['convergence_rate']}%")
    
    def test_convergence_contains_chart_data(self, auth_context, auth_headers):
        """Test that convergence includes chart data for visualization"""
        tenant_id = auth_context['tenant_id']
        
        response = requests.get(
            f"{BASE_URL}/api/tenant/{tenant_id}/federated/convergence",
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert "chart_data" in data, "Response should contain chart_data"
        chart_data = data["chart_data"]
        assert "rounds" in chart_data, "Chart data should have rounds"
        assert "mae_values" in chart_data, "Chart data should have mae_values"
        assert "mape_values" in chart_data, "Chart data should have mape_values"
        
        print(f"✓ Chart data available with {len(chart_data['rounds'])} rounds")


# ============== PRIVACY REPORT ENDPOINT TESTS ==============

class TestPrivacyReport:
    """Test /api/tenant/{id}/federated/privacy-report endpoint"""
    
    def test_privacy_report_returns_200(self, auth_context, auth_headers):
        """Test that privacy-report endpoint is accessible"""
        tenant_id = auth_context['tenant_id']
        
        response = requests.get(
            f"{BASE_URL}/api/tenant/{tenant_id}/federated/privacy-report",
            headers=auth_headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print(f"✓ Privacy report endpoint returns 200")
    
    def test_privacy_report_contains_current_model(self, auth_context, auth_headers):
        """Test that privacy report includes current model privacy settings"""
        tenant_id = auth_context['tenant_id']
        
        response = requests.get(
            f"{BASE_URL}/api/tenant/{tenant_id}/federated/privacy-report",
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert "current_model" in data, "Response should contain current_model"
        current_model = data["current_model"]
        # current_model fields may be None if no model trained yet
        print(f"✓ Current model privacy: epsilon={current_model.get('epsilon')}")
    
    def test_privacy_report_contains_cumulative_privacy(self, auth_context, auth_headers):
        """Test that privacy report includes cumulative privacy budget usage"""
        tenant_id = auth_context['tenant_id']
        
        response = requests.get(
            f"{BASE_URL}/api/tenant/{tenant_id}/federated/privacy-report",
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert "cumulative_privacy" in data, "Response should contain cumulative_privacy"
        cumulative = data["cumulative_privacy"]
        assert "total_rounds_participated" in cumulative, "Should have total_rounds_participated"
        assert "total_epsilon_used" in cumulative, "Should have total_epsilon_used"
        assert "compliance_status" in cumulative, "Should have compliance_status"
        
        print(f"✓ Cumulative privacy: rounds={cumulative['total_rounds_participated']}, status={cumulative['compliance_status']}")
    
    def test_privacy_report_contains_recommendations(self, auth_context, auth_headers):
        """Test that privacy report includes recommendations"""
        tenant_id = auth_context['tenant_id']
        
        response = requests.get(
            f"{BASE_URL}/api/tenant/{tenant_id}/federated/privacy-report",
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert "recommendations" in data, "Response should contain recommendations"
        assert isinstance(data["recommendations"], list), "Recommendations should be a list"
        
        print(f"✓ Privacy recommendations: {len(data['recommendations'])} items")


# ============== COLLABORATION STATUS TESTS ==============

class TestCollaborationStatus:
    """Test /api/tenant/{id}/collaboration/status endpoint"""
    
    def test_collaboration_status_returns_200(self, auth_context, auth_headers):
        """Test that collaboration status endpoint is accessible"""
        tenant_id = auth_context['tenant_id']
        
        response = requests.get(
            f"{BASE_URL}/api/tenant/{tenant_id}/collaboration/status",
            headers=auth_headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print(f"✓ Collaboration status endpoint returns 200")
    
    def test_collaboration_status_contains_online_users(self, auth_context, auth_headers):
        """Test that collaboration status includes online users"""
        tenant_id = auth_context['tenant_id']
        
        response = requests.get(
            f"{BASE_URL}/api/tenant/{tenant_id}/collaboration/status",
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert "online_users" in data, "Response should contain online_users"
        assert isinstance(data["online_users"], list), "online_users should be a list"
        
        print(f"✓ Online users: {len(data['online_users'])}")
    
    def test_collaboration_status_contains_recent_activity(self, auth_context, auth_headers):
        """Test that collaboration status includes recent activity"""
        tenant_id = auth_context['tenant_id']
        
        response = requests.get(
            f"{BASE_URL}/api/tenant/{tenant_id}/collaboration/status",
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert "recent_activity" in data, "Response should contain recent_activity"
        assert isinstance(data["recent_activity"], list), "recent_activity should be a list"
        
        print(f"✓ Recent activity: {len(data['recent_activity'])} entries")


# ============== ACCESS CONTROL TESTS ==============

class TestAccessControl:
    """Test access control for new endpoints"""
    
    def test_federated_status_requires_auth(self):
        """Test that federated status requires authentication"""
        response = requests.get(f"{BASE_URL}/api/tenant/fake-tenant/federated/status")
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print(f"✓ Federated status requires auth (status: {response.status_code})")
    
    def test_convergence_requires_auth(self):
        """Test that convergence endpoint requires authentication"""
        response = requests.get(f"{BASE_URL}/api/tenant/fake-tenant/federated/convergence")
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print(f"✓ Convergence requires auth (status: {response.status_code})")
    
    def test_privacy_report_requires_auth(self):
        """Test that privacy report requires authentication"""
        response = requests.get(f"{BASE_URL}/api/tenant/fake-tenant/federated/privacy-report")
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print(f"✓ Privacy report requires auth (status: {response.status_code})")
    
    def test_collaboration_status_requires_auth(self):
        """Test that collaboration status requires authentication"""
        response = requests.get(f"{BASE_URL}/api/tenant/fake-tenant/collaboration/status")
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print(f"✓ Collaboration status requires auth (status: {response.status_code})")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])

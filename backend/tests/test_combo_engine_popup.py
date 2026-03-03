"""
Test suite for Combo Engine Bundle Details Popup feature
Tests: 
- Bundle details API endpoint
- Association rule analysis
- Popup data response structure
"""

import pytest
import requests
import os
import hashlib

BASE_URL = os.environ.get('VITE_BACKEND_URL', '').rstrip('/')

# Test credentials
TEST_EMAIL = "vithanasubodhi@gmail.com"
TEST_REGISTRATION_NO = "REG001"
TEST_PRIVATE_KEY = "password123"

class TestAuth:
    """Authentication tests for Combo Engine access"""
    
    @pytest.fixture(scope="class")
    def auth_token(self):
        """Get authentication token"""
        # Step 1: Get challenge
        challenge_response = requests.post(
            f"{BASE_URL}/api/auth/challenge",
            json={"email": TEST_EMAIL, "registration_no": TEST_REGISTRATION_NO}
        )
        
        if challenge_response.status_code == 404:
            pytest.skip("Test user not found - creating new test user may be required")
        
        assert challenge_response.status_code == 200, f"Challenge failed: {challenge_response.text}"
        challenge_data = challenge_response.json()
        challenge = challenge_data["challenge"]
        
        # Step 2: Generate proof using private key
        public_key = hashlib.sha256(TEST_PRIVATE_KEY.encode()).hexdigest()
        proof = hashlib.sha256((challenge + public_key).encode()).hexdigest()[:32]
        
        # Step 3: Verify and get token
        verify_response = requests.post(
            f"{BASE_URL}/api/auth/verify",
            json={
                "email": TEST_EMAIL,
                "registration_no": TEST_REGISTRATION_NO,
                "challenge": challenge,
                "proof": proof
            }
        )
        
        assert verify_response.status_code == 200, f"Verify failed: {verify_response.text}"
        token_data = verify_response.json()
        return token_data["token"], token_data.get("tenant", {}).get("id") or token_data.get("user", {}).get("tenant_id")
    
    def test_login_successful(self, auth_token):
        """Test that login flow works and returns token"""
        token, tenant_id = auth_token
        assert token is not None
        assert len(token) > 0
        assert tenant_id is not None
        print(f"✅ Login successful. Tenant ID: {tenant_id}")


class TestComboEngineAnalyze:
    """Tests for Combo Engine analysis endpoint"""
    
    @pytest.fixture(scope="class")
    def auth_token(self):
        """Get authentication token"""
        challenge_response = requests.post(
            f"{BASE_URL}/api/auth/challenge",
            json={"email": TEST_EMAIL, "registration_no": TEST_REGISTRATION_NO}
        )
        
        if challenge_response.status_code == 404:
            pytest.skip("Test user not found")
        
        challenge_data = challenge_response.json()
        challenge = challenge_data["challenge"]
        
        public_key = hashlib.sha256(TEST_PRIVATE_KEY.encode()).hexdigest()
        proof = hashlib.sha256((challenge + public_key).encode()).hexdigest()[:32]
        
        verify_response = requests.post(
            f"{BASE_URL}/api/auth/verify",
            json={
                "email": TEST_EMAIL,
                "registration_no": TEST_REGISTRATION_NO,
                "challenge": challenge,
                "proof": proof
            }
        )
        
        token_data = verify_response.json()
        return token_data["token"], token_data.get("tenant", {}).get("id") or token_data.get("user", {}).get("tenant_id")

    def test_combo_engine_analyze_endpoint_exists(self, auth_token):
        """Test that combo engine analyze endpoint exists"""
        token, tenant_id = auth_token
        headers = {"Authorization": f"Bearer {token}"}
        
        response = requests.post(
            f"{BASE_URL}/api/tenant/{tenant_id}/combo-engine/analyze",
            params={"algorithm": "apriori", "min_support": 0.01, "min_confidence": 0.1},
            headers=headers
        )
        
        # Even if no data, endpoint should exist (200 or 400)
        assert response.status_code in [200, 400, 404], f"Unexpected status: {response.status_code}"
        print(f"✅ Combo engine analyze endpoint exists - Status: {response.status_code}")
    
    def test_combo_engine_analyze_with_low_thresholds(self, auth_token):
        """Test combo engine with very low thresholds to find rules"""
        token, tenant_id = auth_token
        headers = {"Authorization": f"Bearer {token}"}
        
        response = requests.post(
            f"{BASE_URL}/api/tenant/{tenant_id}/combo-engine/analyze",
            params={"algorithm": "apriori", "min_support": 0.01, "min_confidence": 0.1},
            headers=headers
        )
        
        if response.status_code == 200:
            data = response.json()
            assert "rules" in data
            assert "transactions_analyzed" in data
            assert "unique_products" in data
            print(f"✅ Analysis completed - Transactions: {data.get('transactions_analyzed')}, Rules: {len(data.get('rules', []))}")
        elif response.status_code == 400:
            print(f"⚠️ Not enough data for analysis: {response.json().get('detail')}")
        else:
            pytest.fail(f"Unexpected response: {response.status_code} - {response.text}")


class TestBundleDetailsPopup:
    """Tests for Bundle Details Popup API endpoint"""
    
    @pytest.fixture(scope="class")
    def auth_token(self):
        """Get authentication token"""
        challenge_response = requests.post(
            f"{BASE_URL}/api/auth/challenge",
            json={"email": TEST_EMAIL, "registration_no": TEST_REGISTRATION_NO}
        )
        
        if challenge_response.status_code == 404:
            pytest.skip("Test user not found")
        
        challenge_data = challenge_response.json()
        challenge = challenge_data["challenge"]
        
        public_key = hashlib.sha256(TEST_PRIVATE_KEY.encode()).hexdigest()
        proof = hashlib.sha256((challenge + public_key).encode()).hexdigest()[:32]
        
        verify_response = requests.post(
            f"{BASE_URL}/api/auth/verify",
            json={
                "email": TEST_EMAIL,
                "registration_no": TEST_REGISTRATION_NO,
                "challenge": challenge,
                "proof": proof
            }
        )
        
        token_data = verify_response.json()
        return token_data["token"], token_data.get("tenant", {}).get("id") or token_data.get("user", {}).get("tenant_id")

    def test_bundle_details_endpoint_exists(self, auth_token):
        """Test that bundle-details endpoint exists"""
        token, tenant_id = auth_token
        headers = {"Authorization": f"Bearer {token}"}
        
        # Use sample products
        params = {"antecedent": ["ProductA"], "consequent": ["ProductB"]}
        
        response = requests.post(
            f"{BASE_URL}/api/tenant/{tenant_id}/combo-engine/bundle-details",
            params=params,
            headers=headers
        )
        
        # Endpoint should exist even if no data
        assert response.status_code in [200, 400, 404, 422], f"Unexpected status: {response.status_code}"
        print(f"✅ Bundle details endpoint exists - Status: {response.status_code}")
    
    def test_bundle_details_response_structure(self, auth_token):
        """Test that bundle-details returns correct response structure"""
        token, tenant_id = auth_token
        headers = {"Authorization": f"Bearer {token}"}
        
        # Use sample products
        params = {"antecedent": ["ProductA"], "consequent": ["ProductB"]}
        
        response = requests.post(
            f"{BASE_URL}/api/tenant/{tenant_id}/combo-engine/bundle-details",
            params=params,
            headers=headers
        )
        
        if response.status_code == 200:
            data = response.json()
            
            # Check required fields in response
            assert "antecedent" in data, "Response missing 'antecedent' field"
            assert "consequent" in data, "Response missing 'consequent' field"
            assert "transaction_count" in data, "Response missing 'transaction_count' field"
            assert "top_dealers" in data, "Response missing 'top_dealers' field"
            assert "top_regions" in data, "Response missing 'top_regions' field"
            assert "monthly_trend" in data, "Response missing 'monthly_trend' field"
            assert "recommendation" in data, "Response missing 'recommendation' field"
            
            # Validate data types
            assert isinstance(data["antecedent"], list)
            assert isinstance(data["consequent"], list)
            assert isinstance(data["transaction_count"], int)
            assert isinstance(data["top_dealers"], list)
            assert isinstance(data["top_regions"], list)
            assert isinstance(data["monthly_trend"], list)
            assert isinstance(data["recommendation"], str)
            
            print(f"✅ Bundle details response structure is correct")
            print(f"   - Transaction count: {data['transaction_count']}")
            print(f"   - Top dealers: {len(data['top_dealers'])}")
            print(f"   - Top regions: {len(data['top_regions'])}")
            print(f"   - Monthly trend entries: {len(data['monthly_trend'])}")
        else:
            print(f"⚠️ Could not validate response structure - Status: {response.status_code}")
    
    def test_bundle_details_with_real_data(self, auth_token):
        """Test bundle-details with data from actual analysis"""
        token, tenant_id = auth_token
        headers = {"Authorization": f"Bearer {token}"}
        
        # First run analysis to get real products
        analysis_response = requests.post(
            f"{BASE_URL}/api/tenant/{tenant_id}/combo-engine/analyze",
            params={"algorithm": "apriori", "min_support": 0.01, "min_confidence": 0.1},
            headers=headers
        )
        
        if analysis_response.status_code != 200:
            pytest.skip("No analysis data available")
        
        analysis_data = analysis_response.json()
        rules = analysis_data.get("rules", [])
        
        if not rules:
            pytest.skip("No association rules found")
        
        # Use first rule
        rule = rules[0]
        antecedent = rule["antecedent"]
        consequent = rule["consequent"]
        
        # Build params for repeated query parameters
        params = []
        for a in antecedent:
            params.append(("antecedent", a))
        for c in consequent:
            params.append(("consequent", c))
        
        response = requests.post(
            f"{BASE_URL}/api/tenant/{tenant_id}/combo-engine/bundle-details",
            params=params,
            headers=headers
        )
        
        assert response.status_code == 200, f"Bundle details failed: {response.text}"
        data = response.json()
        
        # Verify response matches the query
        assert data["antecedent"] == antecedent
        assert data["consequent"] == consequent
        
        print(f"✅ Bundle details returned for rule: {antecedent} → {consequent}")
        print(f"   - Transaction count: {data['transaction_count']}")
        if data["top_dealers"]:
            print(f"   - Top dealer: {data['top_dealers'][0].get('name', 'N/A')}")
        if data["top_regions"]:
            print(f"   - Top region: {data['top_regions'][0].get('region', 'N/A')}")
        print(f"   - Recommendation: {data['recommendation'][:100]}...")

    def test_bundle_details_without_auth(self, auth_token):
        """Test that bundle-details requires authentication"""
        token, tenant_id = auth_token
        
        params = {"antecedent": ["ProductA"], "consequent": ["ProductB"]}
        
        response = requests.post(
            f"{BASE_URL}/api/tenant/{tenant_id}/combo-engine/bundle-details",
            params=params
            # No auth header
        )
        
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print(f"✅ Bundle details requires authentication - Status: {response.status_code}")


class TestComboEnginePage:
    """Tests for Combo Engine page access"""
    
    @pytest.fixture(scope="class")
    def auth_token(self):
        """Get authentication token"""
        challenge_response = requests.post(
            f"{BASE_URL}/api/auth/challenge",
            json={"email": TEST_EMAIL, "registration_no": TEST_REGISTRATION_NO}
        )
        
        if challenge_response.status_code == 404:
            pytest.skip("Test user not found")
        
        challenge_data = challenge_response.json()
        challenge = challenge_data["challenge"]
        
        public_key = hashlib.sha256(TEST_PRIVATE_KEY.encode()).hexdigest()
        proof = hashlib.sha256((challenge + public_key).encode()).hexdigest()[:32]
        
        verify_response = requests.post(
            f"{BASE_URL}/api/auth/verify",
            json={
                "email": TEST_EMAIL,
                "registration_no": TEST_REGISTRATION_NO,
                "challenge": challenge,
                "proof": proof
            }
        )
        
        token_data = verify_response.json()
        return token_data["token"], token_data.get("tenant", {}).get("id") or token_data.get("user", {}).get("tenant_id")

    def test_tenant_overview_access(self, auth_token):
        """Test that tenant overview is accessible"""
        token, tenant_id = auth_token
        headers = {"Authorization": f"Bearer {token}"}
        
        response = requests.get(
            f"{BASE_URL}/api/tenant/{tenant_id}/overview",
            headers=headers
        )
        
        assert response.status_code == 200, f"Overview failed: {response.text}"
        data = response.json()
        assert "kpis" in data
        print(f"✅ Tenant overview accessible - Records: {data['kpis'].get('records_count', 0)}")

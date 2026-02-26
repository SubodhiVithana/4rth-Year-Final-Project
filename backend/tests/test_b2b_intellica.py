"""
B2B Intellica Backend API Tests
Testing: Auth flow, lookup-regno, tenant isolation, ML endpoints, reports
"""
import pytest
import requests
import os
import hashlib

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://ml-forecasting-test.preview.emergentagent.com')

# Test credentials provided by main agent
TEST_EMAIL = "john@testmfg.com"
TEST_PRIVATE_KEY = "d04699e97a2ab2e7034e6cbbb34c5821e5e0f7f4e3c2d1a0b9c8d7e6f5a4b3c2d1"
TEST_REGNO = "REG20260226319458"


class TestHealthEndpoints:
    """Basic health check tests"""
    
    def test_root_endpoint(self):
        """Test API root endpoint"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        assert data["message"] == "B2B Intellica API"
        print(f"✓ Root endpoint working: {data}")
    
    def test_health_endpoint(self):
        """Test health check endpoint"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        print(f"✓ Health endpoint working: {data}")


class TestLookupRegNo:
    """Test registration number lookup endpoint"""
    
    def test_lookup_regno_existing_user(self):
        """Test lookup for existing user email"""
        response = requests.post(f"{BASE_URL}/api/auth/lookup-regno", json={
            "email": TEST_EMAIL
        })
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert "registration_no" in data
        assert "company_name" in data
        assert data["registration_no"] == TEST_REGNO
        print(f"✓ Lookup regno found: {data}")
    
    def test_lookup_regno_nonexistent_email(self):
        """Test lookup for non-existent email returns 404"""
        response = requests.post(f"{BASE_URL}/api/auth/lookup-regno", json={
            "email": "nonexistent@nowhere.com"
        })
        assert response.status_code == 404
        print(f"✓ Non-existent email returns 404 correctly")
    
    def test_lookup_regno_invalid_email_format(self):
        """Test lookup with invalid email format"""
        response = requests.post(f"{BASE_URL}/api/auth/lookup-regno", json={
            "email": "not-an-email"
        })
        assert response.status_code == 422  # Pydantic validation error
        print(f"✓ Invalid email format returns 422 correctly")


class TestZKPAuthFlow:
    """Test ZKP authentication challenge-verify flow"""
    
    def test_get_challenge_success(self):
        """Test getting ZKP challenge with valid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/challenge", json={
            "email": TEST_EMAIL,
            "registration_no": TEST_REGNO
        })
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert "challenge" in data
        assert len(data["challenge"]) == 32  # 16 bytes = 32 hex chars
        print(f"✓ Challenge received: {data['challenge'][:16]}...")
        return data["challenge"]
    
    def test_get_challenge_wrong_regno(self):
        """Test challenge request with wrong registration number"""
        response = requests.post(f"{BASE_URL}/api/auth/challenge", json={
            "email": TEST_EMAIL,
            "registration_no": "WRONG_REGNO"
        })
        assert response.status_code == 404
        print(f"✓ Wrong regno returns 404 correctly")
    
    def test_get_challenge_wrong_email(self):
        """Test challenge request with wrong email"""
        response = requests.post(f"{BASE_URL}/api/auth/challenge", json={
            "email": "wrong@wrong.com",
            "registration_no": TEST_REGNO
        })
        assert response.status_code == 404
        print(f"✓ Wrong email returns 404 correctly")
    
    def test_full_login_flow(self):
        """Test complete ZKP login flow: challenge -> verify"""
        # Step 1: Get challenge
        challenge_response = requests.post(f"{BASE_URL}/api/auth/challenge", json={
            "email": TEST_EMAIL,
            "registration_no": TEST_REGNO
        })
        assert challenge_response.status_code == 200
        challenge = challenge_response.json()["challenge"]
        
        # Step 2: Generate proof (simulated ZKP)
        # Proof = sha256(challenge + public_key)[:32]
        public_key = hashlib.sha256(TEST_PRIVATE_KEY.encode()).hexdigest()
        proof = hashlib.sha256((challenge + public_key).encode()).hexdigest()[:32]
        
        # Step 3: Verify proof
        verify_response = requests.post(f"{BASE_URL}/api/auth/verify", json={
            "email": TEST_EMAIL,
            "registration_no": TEST_REGNO,
            "challenge": challenge,
            "proof": proof
        })
        assert verify_response.status_code == 200, f"Verify failed: {verify_response.text}"
        data = verify_response.json()
        assert "token" in data
        assert "user" in data
        assert "tenant" in data
        assert data["user"]["email"] == TEST_EMAIL
        print(f"✓ Full ZKP login flow completed. User: {data['user']['name']}")
        return data["token"], data["tenant"]["id"]
    
    def test_verify_with_invalid_proof(self):
        """Test verification with invalid proof fails"""
        # Get challenge first
        challenge_response = requests.post(f"{BASE_URL}/api/auth/challenge", json={
            "email": TEST_EMAIL,
            "registration_no": TEST_REGNO
        })
        assert challenge_response.status_code == 200
        challenge = challenge_response.json()["challenge"]
        
        # Try to verify with wrong proof
        verify_response = requests.post(f"{BASE_URL}/api/auth/verify", json={
            "email": TEST_EMAIL,
            "registration_no": TEST_REGNO,
            "challenge": challenge,
            "proof": "wrong_proof_value_123"
        })
        assert verify_response.status_code == 401
        print(f"✓ Invalid proof correctly rejected with 401")


class TestSignupFlow:
    """Test tenant/user signup flow"""
    
    def test_signup_creates_tenant_and_user(self):
        """Test signup creates new tenant with unique registration number"""
        import uuid
        unique_suffix = str(uuid.uuid4())[:8]
        
        response = requests.post(f"{BASE_URL}/api/auth/signup", json={
            "company_name": f"Test Company {unique_suffix}",
            "industry": "Electronics Manufacturing",
            "region": "Western",
            "admin_name": "Test Admin",
            "admin_email": f"test_{unique_suffix}@testcompany.com"
        })
        assert response.status_code == 200, f"Signup failed: {response.text}"
        data = response.json()
        
        # Verify response structure
        assert "tenant" in data
        assert "user" in data
        assert "private_key" in data
        
        # Verify tenant data
        assert "registration_no" in data["tenant"]
        assert data["tenant"]["registration_no"].startswith("REG")
        assert data["tenant"]["company_name"] == f"Test Company {unique_suffix}"
        
        # Verify user data
        assert data["user"]["email"] == f"test_{unique_suffix}@testcompany.com"
        assert data["user"]["role"] == "admin"
        
        # Verify private key is generated
        assert len(data["private_key"]) == 64  # 32 bytes = 64 hex chars
        
        print(f"✓ Signup successful. RegNo: {data['tenant']['registration_no']}")
    
    def test_signup_duplicate_email_fails(self):
        """Test signup with existing email fails"""
        response = requests.post(f"{BASE_URL}/api/auth/signup", json={
            "company_name": "Duplicate Company",
            "industry": "Textiles & Apparel",
            "region": "Central",
            "admin_name": "Duplicate Admin",
            "admin_email": TEST_EMAIL  # Existing email
        })
        assert response.status_code == 400
        assert "already registered" in response.json()["detail"].lower()
        print(f"✓ Duplicate email correctly rejected")


class TestTenantIsolation:
    """Test multi-tenant data isolation"""
    
    @pytest.fixture
    def auth_token_and_tenant(self):
        """Get auth token and tenant ID for test user"""
        # Get challenge
        challenge_response = requests.post(f"{BASE_URL}/api/auth/challenge", json={
            "email": TEST_EMAIL,
            "registration_no": TEST_REGNO
        })
        assert challenge_response.status_code == 200
        challenge = challenge_response.json()["challenge"]
        
        # Generate proof
        public_key = hashlib.sha256(TEST_PRIVATE_KEY.encode()).hexdigest()
        proof = hashlib.sha256((challenge + public_key).encode()).hexdigest()[:32]
        
        # Verify
        verify_response = requests.post(f"{BASE_URL}/api/auth/verify", json={
            "email": TEST_EMAIL,
            "registration_no": TEST_REGNO,
            "challenge": challenge,
            "proof": proof
        })
        assert verify_response.status_code == 200
        data = verify_response.json()
        return data["token"], data["tenant"]["id"]
    
    def test_tenant_overview_access_own_data(self, auth_token_and_tenant):
        """Test user can access their own tenant overview"""
        token, tenant_id = auth_token_and_tenant
        headers = {"Authorization": f"Bearer {token}"}
        
        response = requests.get(f"{BASE_URL}/api/tenant/{tenant_id}/overview", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "kpis" in data
        print(f"✓ User can access own tenant overview")
    
    def test_tenant_access_other_tenant_blocked(self, auth_token_and_tenant):
        """Test user cannot access other tenant's data"""
        token, _ = auth_token_and_tenant
        headers = {"Authorization": f"Bearer {token}"}
        
        # Try to access a different tenant
        fake_tenant_id = "00000000-0000-0000-0000-000000000000"
        response = requests.get(f"{BASE_URL}/api/tenant/{fake_tenant_id}/overview", headers=headers)
        assert response.status_code == 403
        assert "access denied" in response.json()["detail"].lower()
        print(f"✓ Access to other tenant correctly blocked with 403")


class TestMLEndpoints:
    """Test ML forecasting endpoints"""
    
    @pytest.fixture
    def auth_token_and_tenant(self):
        """Get auth token and tenant ID for test user"""
        challenge_response = requests.post(f"{BASE_URL}/api/auth/challenge", json={
            "email": TEST_EMAIL,
            "registration_no": TEST_REGNO
        })
        challenge = challenge_response.json()["challenge"]
        public_key = hashlib.sha256(TEST_PRIVATE_KEY.encode()).hexdigest()
        proof = hashlib.sha256((challenge + public_key).encode()).hexdigest()[:32]
        
        verify_response = requests.post(f"{BASE_URL}/api/auth/verify", json={
            "email": TEST_EMAIL,
            "registration_no": TEST_REGNO,
            "challenge": challenge,
            "proof": proof
        })
        data = verify_response.json()
        return data["token"], data["tenant"]["id"]
    
    def test_analyze_dataset_endpoint(self, auth_token_and_tenant):
        """Test ML analyze-dataset endpoint returns model recommendations"""
        token, tenant_id = auth_token_and_tenant
        headers = {"Authorization": f"Bearer {token}"}
        
        response = requests.post(f"{BASE_URL}/api/tenant/{tenant_id}/ml/analyze-dataset", headers=headers)
        
        # May return 400 if not enough data, which is valid
        if response.status_code == 400:
            assert "not enough data" in response.json()["detail"].lower()
            print(f"✓ Analyze dataset correctly returns 400 when insufficient data")
        else:
            assert response.status_code == 200
            data = response.json()
            assert "analysis" in data
            assert "recommended_model" in data
            assert "models" in data
            print(f"✓ Analyze dataset returned recommendation: {data.get('recommended_model')}")


class TestReportsEndpoints:
    """Test report generation and download endpoints"""
    
    @pytest.fixture
    def auth_token_and_tenant(self):
        """Get auth token and tenant ID"""
        challenge_response = requests.post(f"{BASE_URL}/api/auth/challenge", json={
            "email": TEST_EMAIL,
            "registration_no": TEST_REGNO
        })
        challenge = challenge_response.json()["challenge"]
        public_key = hashlib.sha256(TEST_PRIVATE_KEY.encode()).hexdigest()
        proof = hashlib.sha256((challenge + public_key).encode()).hexdigest()[:32]
        
        verify_response = requests.post(f"{BASE_URL}/api/auth/verify", json={
            "email": TEST_EMAIL,
            "registration_no": TEST_REGNO,
            "challenge": challenge,
            "proof": proof
        })
        data = verify_response.json()
        return data["token"], data["tenant"]["id"]
    
    def test_generate_report(self, auth_token_and_tenant):
        """Test report generation endpoint"""
        token, tenant_id = auth_token_and_tenant
        headers = {"Authorization": f"Bearer {token}"}
        
        response = requests.post(f"{BASE_URL}/api/tenant/{tenant_id}/reports/generate?report_type=summary", headers=headers)
        assert response.status_code == 200, f"Report generation failed: {response.text}"
        data = response.json()
        assert "id" in data
        assert "summary" in data
        print(f"✓ Report generated: {data['id']}")
    
    def test_download_csv_report(self, auth_token_and_tenant):
        """Test CSV report download"""
        token, tenant_id = auth_token_and_tenant
        headers = {"Authorization": f"Bearer {token}"}
        
        response = requests.get(f"{BASE_URL}/api/tenant/{tenant_id}/reports/download/csv", headers=headers)
        assert response.status_code == 200
        assert "text/csv" in response.headers.get("content-type", "")
        print(f"✓ CSV download working")
    
    def test_download_pdf_report(self, auth_token_and_tenant):
        """Test PDF report download"""
        token, tenant_id = auth_token_and_tenant
        headers = {"Authorization": f"Bearer {token}"}
        
        response = requests.get(f"{BASE_URL}/api/tenant/{tenant_id}/reports/download/pdf", headers=headers)
        assert response.status_code == 200
        assert "application/pdf" in response.headers.get("content-type", "")
        print(f"✓ PDF download working")


class TestCommonDashboardEndpoints:
    """Test common dashboard endpoints (industry trends, global forecast, etc.)"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token"""
        challenge_response = requests.post(f"{BASE_URL}/api/auth/challenge", json={
            "email": TEST_EMAIL,
            "registration_no": TEST_REGNO
        })
        challenge = challenge_response.json()["challenge"]
        public_key = hashlib.sha256(TEST_PRIVATE_KEY.encode()).hexdigest()
        proof = hashlib.sha256((challenge + public_key).encode()).hexdigest()[:32]
        
        verify_response = requests.post(f"{BASE_URL}/api/auth/verify", json={
            "email": TEST_EMAIL,
            "registration_no": TEST_REGNO,
            "challenge": challenge,
            "proof": proof
        })
        return verify_response.json()["token"]
    
    def test_industry_trends(self, auth_token):
        """Test industry trends endpoint"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(f"{BASE_URL}/api/common/industry-trends", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "trends" in data
        print(f"✓ Industry trends returned {len(data['trends'])} months")
    
    def test_global_forecast(self, auth_token):
        """Test global forecast endpoint"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(f"{BASE_URL}/api/common/global-forecast", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "model" in data
        assert "forecast" in data
        print(f"✓ Global forecast returned")
    
    def test_platform_health(self, auth_token):
        """Test platform health endpoint"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(f"{BASE_URL}/api/common/platform-health", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "system_status" in data
        assert data["system_status"] == "healthy"
        print(f"✓ Platform health: {data['system_status']}")


class TestRecoveryFlow:
    """Test key recovery via OTP flow"""
    
    def test_send_recovery_otp(self):
        """Test sending recovery OTP to registered email"""
        response = requests.post(f"{BASE_URL}/api/auth/recover/send-otp", json={
            "email": TEST_EMAIL
        })
        assert response.status_code == 200
        data = response.json()
        assert "otp_for_demo" in data
        assert "registration_no" in data
        assert len(data["otp_for_demo"]) == 6  # 6-digit OTP
        print(f"✓ Recovery OTP sent: {data['otp_for_demo']}")
    
    def test_send_recovery_otp_unregistered_email(self):
        """Test recovery OTP for unregistered email fails"""
        response = requests.post(f"{BASE_URL}/api/auth/recover/send-otp", json={
            "email": "unregistered@nowhere.com"
        })
        assert response.status_code == 404
        print(f"✓ Unregistered email recovery correctly rejected")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])

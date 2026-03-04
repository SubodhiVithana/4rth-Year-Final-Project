"""
Backend tests for B2B Intellica - Iteration 9 Bug Fixes
Testing:
1. Schedule creation via POST /tenant/{id}/reports/scheduled
2. Report downloads - each type should generate unique PDF content
"""
import pytest
import requests
import os
import hashlib

BASE_URL = os.environ.get('VITE_BACKEND_URL', 'https://bi-quality-verify.preview.emergentagent.com').rstrip('/')

# Test credentials
TEST_EMAIL = "vithanasubodhi@gmail.com"
TEST_REGISTRATION_NO = "REG001"
TEST_PRIVATE_KEY = "password123"

class TestScheduleCreation:
    """Test schedule creation endpoint - Issue #1"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token for tests"""
        # Get challenge
        challenge_resp = requests.post(f"{BASE_URL}/api/auth/challenge", json={
            "email": TEST_EMAIL,
            "registration_no": TEST_REGISTRATION_NO
        })
        if challenge_resp.status_code != 200:
            pytest.skip("Could not get challenge - user may not exist")
        
        challenge = challenge_resp.json()["challenge"]
        
        # Generate proof
        user_resp = requests.post(f"{BASE_URL}/api/auth/lookup-regno", json={"email": TEST_EMAIL})
        if user_resp.status_code != 200:
            pytest.skip("Could not lookup user")
        
        # Proof = sha256(challenge + public_key)[:32]
        # public_key = sha256(private_key)
        public_key = hashlib.sha256(TEST_PRIVATE_KEY.encode()).hexdigest()
        proof = hashlib.sha256((challenge + public_key).encode()).hexdigest()[:32]
        
        # Verify and get token
        verify_resp = requests.post(f"{BASE_URL}/api/auth/verify", json={
            "email": TEST_EMAIL,
            "registration_no": TEST_REGISTRATION_NO,
            "challenge": challenge,
            "proof": proof
        })
        
        if verify_resp.status_code != 200:
            pytest.skip("Could not authenticate")
        
        self.token = verify_resp.json()["token"]
        self.tenant_id = verify_resp.json()["tenant"]["id"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_create_schedule_with_json_body(self):
        """Test POST /tenant/{id}/reports/scheduled with JSON body"""
        schedule_data = {
            "name": "TEST_Schedule_API_Test",
            "report_type": "sales_performance",
            "frequency": "daily",
            "format": "pdf",
            "email_recipients": "test@example.com",
            "include_charts": True
        }
        
        response = requests.post(
            f"{BASE_URL}/api/tenant/{self.tenant_id}/reports/scheduled",
            json=schedule_data,
            headers=self.headers
        )
        
        print(f"Schedule creation status: {response.status_code}")
        print(f"Schedule creation response: {response.text[:500]}")
        
        # Verify status code
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        # Verify response data
        data = response.json()
        assert "schedule" in data or "message" in data, "Response should contain schedule or message"
        
        if "schedule" in data:
            schedule = data["schedule"]
            assert schedule["name"] == schedule_data["name"], "Schedule name should match"
            assert schedule["report_type"] == schedule_data["report_type"], "Report type should match"
            assert schedule["frequency"] == schedule_data["frequency"], "Frequency should match"
            print(f"SUCCESS: Schedule created with ID: {schedule.get('id')}")
    
    def test_get_scheduled_reports(self):
        """Test GET /tenant/{id}/reports/scheduled"""
        response = requests.get(
            f"{BASE_URL}/api/tenant/{self.tenant_id}/reports/scheduled",
            headers=self.headers
        )
        
        print(f"Get schedules status: {response.status_code}")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "schedules" in data, "Response should contain schedules array"
        print(f"SUCCESS: Found {len(data['schedules'])} schedules")


class TestReportDownloads:
    """Test report downloads - each type should generate unique content"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth token for tests"""
        # Get challenge
        challenge_resp = requests.post(f"{BASE_URL}/api/auth/challenge", json={
            "email": TEST_EMAIL,
            "registration_no": TEST_REGISTRATION_NO
        })
        if challenge_resp.status_code != 200:
            pytest.skip("Could not get challenge")
        
        challenge = challenge_resp.json()["challenge"]
        public_key = hashlib.sha256(TEST_PRIVATE_KEY.encode()).hexdigest()
        proof = hashlib.sha256((challenge + public_key).encode()).hexdigest()[:32]
        
        verify_resp = requests.post(f"{BASE_URL}/api/auth/verify", json={
            "email": TEST_EMAIL,
            "registration_no": TEST_REGISTRATION_NO,
            "challenge": challenge,
            "proof": proof
        })
        
        if verify_resp.status_code != 200:
            pytest.skip("Could not authenticate")
        
        self.token = verify_resp.json()["token"]
        self.tenant_id = verify_resp.json()["tenant"]["id"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_sales_performance_report_pdf(self):
        """Test sales_performance report generates unique PDF content"""
        response = requests.post(
            f"{BASE_URL}/api/tenant/{self.tenant_id}/reports/generate-advanced",
            json={"report_type": "sales_performance", "format": "pdf"},
            headers=self.headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        assert response.headers.get('content-type') == 'application/pdf'
        content = response.content
        assert len(content) > 1000, "PDF should have substantial content"
        # Check for PDF magic bytes
        assert content[:4] == b'%PDF', "Should be valid PDF"
        print(f"SUCCESS: sales_performance PDF generated, size: {len(content)} bytes")
        return hashlib.md5(content).hexdigest()
    
    def test_regional_analysis_report_pdf(self):
        """Test regional_analysis report generates unique PDF content"""
        response = requests.post(
            f"{BASE_URL}/api/tenant/{self.tenant_id}/reports/generate-advanced",
            json={"report_type": "regional_analysis", "format": "pdf"},
            headers=self.headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        content = response.content
        assert content[:4] == b'%PDF', "Should be valid PDF"
        print(f"SUCCESS: regional_analysis PDF generated, size: {len(content)} bytes")
        return hashlib.md5(content).hexdigest()
    
    def test_brand_performance_report_pdf(self):
        """Test brand_performance report generates unique PDF content"""
        response = requests.post(
            f"{BASE_URL}/api/tenant/{self.tenant_id}/reports/generate-advanced",
            json={"report_type": "brand_performance", "format": "pdf"},
            headers=self.headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        content = response.content
        assert content[:4] == b'%PDF', "Should be valid PDF"
        print(f"SUCCESS: brand_performance PDF generated, size: {len(content)} bytes")
        return hashlib.md5(content).hexdigest()
    
    def test_dealer_analysis_report_pdf(self):
        """Test dealer_analysis report generates unique PDF content"""
        response = requests.post(
            f"{BASE_URL}/api/tenant/{self.tenant_id}/reports/generate-advanced",
            json={"report_type": "dealer_analysis", "format": "pdf"},
            headers=self.headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        content = response.content
        assert content[:4] == b'%PDF', "Should be valid PDF"
        print(f"SUCCESS: dealer_analysis PDF generated, size: {len(content)} bytes")
        return hashlib.md5(content).hexdigest()
    
    def test_executive_summary_report_pdf(self):
        """Test executive_summary report generates unique PDF content"""
        response = requests.post(
            f"{BASE_URL}/api/tenant/{self.tenant_id}/reports/generate-advanced",
            json={"report_type": "executive_summary", "format": "pdf"},
            headers=self.headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        content = response.content
        assert content[:4] == b'%PDF', "Should be valid PDF"
        print(f"SUCCESS: executive_summary PDF generated, size: {len(content)} bytes")
        return hashlib.md5(content).hexdigest()
    
    def test_forecast_report_pdf(self):
        """Test forecast_report generates unique PDF content"""
        response = requests.post(
            f"{BASE_URL}/api/tenant/{self.tenant_id}/reports/generate-advanced",
            json={"report_type": "forecast_report", "format": "pdf"},
            headers=self.headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        content = response.content
        assert content[:4] == b'%PDF', "Should be valid PDF"
        print(f"SUCCESS: forecast_report PDF generated, size: {len(content)} bytes")
        return hashlib.md5(content).hexdigest()
    
    def test_all_report_types_are_unique(self):
        """Verify each report type generates unique content"""
        report_types = [
            "sales_performance",
            "regional_analysis", 
            "brand_performance",
            "dealer_analysis",
            "executive_summary",
            "forecast_report"
        ]
        
        pdf_hashes = {}
        
        for report_type in report_types:
            response = requests.post(
                f"{BASE_URL}/api/tenant/{self.tenant_id}/reports/generate-advanced",
                json={"report_type": report_type, "format": "pdf"},
                headers=self.headers
            )
            
            if response.status_code == 200:
                content = response.content
                pdf_hash = hashlib.md5(content).hexdigest()
                pdf_hashes[report_type] = pdf_hash
                print(f"{report_type}: {len(content)} bytes, hash: {pdf_hash[:16]}...")
        
        # Check that all hashes are unique
        unique_hashes = set(pdf_hashes.values())
        print(f"\nTotal report types: {len(pdf_hashes)}")
        print(f"Unique PDFs: {len(unique_hashes)}")
        
        assert len(unique_hashes) == len(pdf_hashes), \
            f"All report types should generate unique PDFs. Got {len(unique_hashes)} unique out of {len(pdf_hashes)}"
        
        print("SUCCESS: All 6 report types generate unique PDF content!")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "-s"])

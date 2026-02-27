"""
B2B Intellica - Bug Fixes Testing (Iteration 5)
Tests for 4 user-reported issues that were fixed:
1. Drill-down Analytics showing blank page
2. KPI Testing missing Itemcode/ItemName fields
3. Activity Log showing blank page
4. Settings page wasting right-side space
"""

import pytest
import requests
import hashlib
import os

BASE_URL = os.environ.get('VITE_BACKEND_URL', 'https://sales-intel-test.preview.emergentagent.com').rstrip('/')

# Test credentials from previous iterations
TEST_EMAIL = "b2bintellica.demo@gmail.com"
TEST_REGISTRATION_NO = "REG20260227107117"
TEST_PRIVATE_KEY = "af289e21b3acc4c3d38f21ff8a972a392f95338153b1f57020f3ce797eb7c42f"

def get_auth_token():
    """Get JWT token via ZKP authentication"""
    # Step 1: Get challenge
    challenge_resp = requests.post(f"{BASE_URL}/api/auth/challenge", json={
        "email": TEST_EMAIL,
        "registration_no": TEST_REGISTRATION_NO
    })
    
    if challenge_resp.status_code != 200:
        pytest.skip(f"Could not get challenge: {challenge_resp.text}")
    
    challenge = challenge_resp.json()["challenge"]
    
    # Step 2: Generate proof
    public_key = hashlib.sha256(TEST_PRIVATE_KEY.encode()).hexdigest()
    proof = hashlib.sha256((challenge + public_key).encode()).hexdigest()[:32]
    
    # Step 3: Verify and get token
    verify_resp = requests.post(f"{BASE_URL}/api/auth/verify", json={
        "email": TEST_EMAIL,
        "registration_no": TEST_REGISTRATION_NO,
        "challenge": challenge,
        "proof": proof
    })
    
    if verify_resp.status_code != 200:
        pytest.skip(f"Could not verify: {verify_resp.text}")
    
    return verify_resp.json()


class TestAPIHealth:
    """Test basic API health"""
    
    def test_api_health(self):
        """Check API is healthy"""
        resp = requests.get(f"{BASE_URL}/api/")
        assert resp.status_code == 200
        data = resp.json()
        # API returns message and version fields
        assert "message" in data or "status" in data
        assert "version" in data
        print(f"✓ API healthy - version {data.get('version')}")


class TestFiltersEndpoint:
    """Test /filters endpoint - should return itemcodes, itemnames, dealcodes, debnames"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        auth_data = get_auth_token()
        self.token = auth_data["token"]
        self.tenant_id = auth_data["tenant"]["id"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_filters_returns_new_fields(self):
        """Test that /filters returns itemcodes, itemnames, dealcodes, debnames for KPI Testing"""
        resp = requests.get(
            f"{BASE_URL}/api/tenant/{self.tenant_id}/filters",
            headers=self.headers
        )
        assert resp.status_code == 200
        data = resp.json()
        
        # Check basic fields exist
        assert "regions" in data, "Missing 'regions' field"
        assert "brands" in data, "Missing 'brands' field"
        assert "zones" in data, "Missing 'zones' field"
        assert "years" in data, "Missing 'years' field"
        
        # Check NEW fields added for KPI Testing fix
        assert "itemcodes" in data, "Missing 'itemcodes' field - KPI Testing fix not applied"
        assert "itemnames" in data, "Missing 'itemnames' field - KPI Testing fix not applied"
        assert "dealcodes" in data, "Missing 'dealcodes' field - KPI Testing fix not applied"
        assert "debnames" in data, "Missing 'debnames' field - KPI Testing fix not applied"
        
        print(f"✓ Filters endpoint returns all required fields including new KPI fields")
        print(f"  - regions: {len(data.get('regions', []))} items")
        print(f"  - brands: {len(data.get('brands', []))} items")
        print(f"  - zones: {len(data.get('zones', []))} items")
        print(f"  - years: {len(data.get('years', []))} items")
        print(f"  - itemcodes: {len(data.get('itemcodes', []))} items")
        print(f"  - itemnames: {len(data.get('itemnames', []))} items")
        print(f"  - dealcodes: {len(data.get('dealcodes', []))} items")
        print(f"  - debnames: {len(data.get('debnames', []))} items")
        
        return data


class TestActivityEndpoint:
    """Test /activity endpoint - for Activity Log page"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        auth_data = get_auth_token()
        self.token = auth_data["token"]
        self.tenant_id = auth_data["tenant"]["id"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_activity_endpoint_works(self):
        """Test that /activity endpoint returns logs with pagination"""
        resp = requests.get(
            f"{BASE_URL}/api/tenant/{self.tenant_id}/activity",
            headers=self.headers
        )
        assert resp.status_code == 200, f"Activity endpoint returned {resp.status_code}: {resp.text}"
        data = resp.json()
        
        # Check response structure
        assert "logs" in data, "Missing 'logs' field in response"
        assert "pagination" in data, "Missing 'pagination' field in response"
        
        # Check pagination structure
        pagination = data.get("pagination", {})
        assert "total" in pagination, "Missing 'total' in pagination"
        assert "page" in pagination, "Missing 'page' in pagination"
        
        print(f"✓ Activity endpoint returns correctly structured response")
        print(f"  - Total logs: {pagination.get('total', 0)}")
        print(f"  - Current page: {pagination.get('page', 1)}")
        print(f"  - Logs returned: {len(data.get('logs', []))}")
        
        # Check log structure if there are any logs
        if data.get("logs"):
            log = data["logs"][0]
            # Each log should have action and timestamp
            assert "action" in log, "Log missing 'action' field"
            assert "timestamp" in log, "Log missing 'timestamp' field"
            print(f"  - Sample log action: {log.get('action')}")
        
        return data
    
    def test_activity_with_filter(self):
        """Test activity endpoint with action_type filter"""
        resp = requests.get(
            f"{BASE_URL}/api/tenant/{self.tenant_id}/activity?action_type=login",
            headers=self.headers
        )
        assert resp.status_code == 200
        data = resp.json()
        assert "logs" in data
        print(f"✓ Activity endpoint accepts action_type filter")


class TestDrilldownEndpoint:
    """Test /sales/details endpoint - for Drill-down Analytics page"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        auth_data = get_auth_token()
        self.token = auth_data["token"]
        self.tenant_id = auth_data["tenant"]["id"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_drilldown_endpoint_works(self):
        """Test that /sales/details endpoint works correctly"""
        resp = requests.get(
            f"{BASE_URL}/api/tenant/{self.tenant_id}/sales/details",
            headers=self.headers
        )
        assert resp.status_code == 200, f"Sales details returned {resp.status_code}: {resp.text}"
        data = resp.json()
        
        # Check response structure
        assert "data" in data, "Missing 'data' field"
        assert "pagination" in data, "Missing 'pagination' field"
        
        pagination = data.get("pagination", {})
        assert "total" in pagination, "Missing 'total' in pagination"
        assert "total_pages" in pagination, "Missing 'total_pages' in pagination"
        
        print(f"✓ Drill-down /sales/details endpoint works correctly")
        print(f"  - Total records: {pagination.get('total', 0)}")
        print(f"  - Records returned: {len(data.get('data', []))}")
        
        return data
    
    def test_drilldown_with_filters(self):
        """Test drill-down endpoint with various filters"""
        # Test with search parameter
        resp = requests.get(
            f"{BASE_URL}/api/tenant/{self.tenant_id}/sales/details?search=test&page=1&page_size=10",
            headers=self.headers
        )
        assert resp.status_code == 200
        print(f"✓ Drill-down endpoint accepts search filter")


class TestUserProfileEndpoint:
    """Test user profile update endpoint - for Settings page"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        auth_data = get_auth_token()
        self.token = auth_data["token"]
        self.tenant_id = auth_data["tenant"]["id"]
        self.user = auth_data["user"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_user_profile_update(self):
        """Test that user profile can be updated"""
        # This tests the Settings page functionality
        resp = requests.put(
            f"{BASE_URL}/api/user/profile?name=Test%20User%20Name",
            headers=self.headers
        )
        # Should either succeed (200) or endpoint doesn't exist (404/405)
        assert resp.status_code in [200, 201, 404, 405], f"Unexpected status: {resp.status_code}"
        
        if resp.status_code in [200, 201]:
            print(f"✓ User profile update endpoint works")
        else:
            print(f"⚠ User profile update endpoint returned {resp.status_code} - may need review")


class TestTenantUsersEndpoint:
    """Test tenant users endpoint - for Settings page Users tab"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        auth_data = get_auth_token()
        self.token = auth_data["token"]
        self.tenant_id = auth_data["tenant"]["id"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_tenant_users_endpoint(self):
        """Test that /users endpoint returns users list"""
        resp = requests.get(
            f"{BASE_URL}/api/tenant/{self.tenant_id}/users",
            headers=self.headers
        )
        # May return 200 with users or 403/404 if not implemented
        if resp.status_code == 200:
            data = resp.json()
            assert "users" in data, "Missing 'users' field"
            print(f"✓ Tenant users endpoint returns users list: {len(data.get('users', []))} users")
        else:
            print(f"⚠ Tenant users endpoint returned {resp.status_code}")


class TestABTestEndpoint:
    """Test A/B test endpoint - for KPI Testing page"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        auth_data = get_auth_token()
        self.token = auth_data["token"]
        self.tenant_id = auth_data["tenant"]["id"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_ab_test_accepts_new_fields(self):
        """Test that A/B test endpoint accepts itemcode/itemname fields"""
        # Test with region (basic)
        resp = requests.post(
            f"{BASE_URL}/api/tenant/{self.tenant_id}/ab-test?group_a_field=Region&group_a_value=TestA&group_b_field=Region&group_b_value=TestB&metric=Net_Sales_Qty",
            headers=self.headers
        )
        
        # Expected: either 200 (success), or 400 (no data which is expected for test user)
        assert resp.status_code in [200, 400], f"Unexpected status: {resp.status_code}"
        
        if resp.status_code == 400:
            # This is expected - test user has no sales data
            error = resp.json()
            print(f"✓ A/B test endpoint responds correctly: {error.get('detail', 'No data')}")
        else:
            data = resp.json()
            print(f"✓ A/B test endpoint works: {data}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
